/**
 * GlobeView — the interactive 3D Earth of the reference dashboard.
 *
 * Built on globe.gl (three.js). The globe surface uses a small custom shader
 * that reproduces the reference look: a deep navy ocean, warm gold city
 * lights, faint blue topographic contours and a blue atmospheric rim.
 *
 * Interaction model:
 *  - Drag to rotate, wheel/pinch to zoom (OrbitControls, touch supported).
 *  - Idle auto-rotation, paused on interaction and while a popup is open.
 *  - `opsynta:reset-view` window event restores the default camera.
 *  - Destination / info / alert markers are DOM elements with CSS animations;
 *    hovering them opens popups (with sound) positioned via rAF tracking.
 *  - Hovering a country polygon opens the country intelligence popup.
 *  - A white pulse pin marks the primary lane for the transit callout; its
 *    screen position is broadcast for the thin leader line.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import Globe from 'globe.gl';
import type { MarkerView, RouteView } from '../types';
import { store } from '../services/store';
import { sound } from '../audio/sound';
import { useAppData } from '../hooks/useStore';
import { deviceProfile, FpsGovernor } from '../services/deviceProfile';
import { attachCountryLayer, loadCountries, disposeCountryGeometry } from '../services/countryLayer';
import { PortPopup } from './popups/PortPopup';
import { CountryPopup } from './popups/CountryPopup';
import { EventPopup } from './popups/EventPopup';
import { PartnerPopup } from './popups/PartnerPopup';
import { routerStore } from '../router/store';
import { useRouterData } from '../hooks/useRouter';

/* globe.gl's default export is a factory at runtime; its bundled types model it
   as a constructor. Cast once at the boundary so the rest stays typed. */
const createGlobe = Globe as unknown as (config?: any) => (el: HTMLElement | string) => any;

type AnyGlobe = any;

type CalloutMarker = {
  id: string;
  kind: 'callout';
  label: string;
  latitude: number;
  longitude: number;
  recordIds: string[];
};

type GlobeMarker = MarkerView | CalloutMarker;

type ActivePopup =
  | { kind: 'port'; markerEl: HTMLElement; locationId: string; label: string; closing?: boolean }
  | { kind: 'event'; markerEl: HTMLElement; recordId: string; closing?: boolean }
  | { kind: 'partner'; markerEl: HTMLElement; partnerKey: string; closing?: boolean }
  | { kind: 'country'; code: string; name: string; mouseX: number; mouseY: number; closing?: boolean }
  | null;

/* Opening composition matches the reference dashboard: the Americas in the
   centre, Europe / Africa on the right rim, with the primary lane (Montreal)
   sitting near the middle so its white pulse pin is visible at rest. */
const DEFAULT_POV = { lat: 15, lng: -72, altitude: 2.34 };

/**
 * Default camera for the current viewport. On wide screens the reference
 * altitude is used as-is; on narrow portrait screens the camera pulls back so
 * the whole globe fits inside the frame instead of being cropped at the sides.
 */
function defaultPov() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const baseDiameter = 0.64 * h;
  if (baseDiameter <= w * 0.9) return DEFAULT_POV;
  const target = Math.max(220, w * 0.86);
  const altitude = Math.min(6.6, Math.max(DEFAULT_POV.altitude, (2.14 * h) / target - 1));
  return { ...DEFAULT_POV, altitude };
}
const IDLE_RESUME_MS = 10000;

/** Adaptive rendering profile (mobile 3D performance work). */
const profile = deviceProfile.profile;
const fpsGovernor = new FpsGovernor();

/** Texture URLs for the active tier — mobile tiers use the 2K WebP set. */
const TEXTURE_SETS = {
  mobile: {
    globe: '/textures/mobile/earth-night.webp',
    bump: '/textures/mobile/earth-topology.png',
  },
  full: {
    globe: '/textures/earth-night.jpg',
    bump: '/textures/earth-topology.png',
  },
} as const;

type TextureSet = (typeof TEXTURE_SETS)['mobile' | 'full'];
const desiredTextures: TextureSet = deviceProfile.profile.textureDir ? TEXTURE_SETS.mobile : TEXTURE_SETS.full;

function preloadImage(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

/** If any tier texture is missing, fall back to the full-resolution set. */
async function verifyTextureSet(set: TextureSet): Promise<TextureSet> {
  if (set === TEXTURE_SETS.full) return set;
  const ok = await Promise.all([set.globe, set.bump].map(preloadImage));
  return ok.every(Boolean) ? set : TEXTURE_SETS.full;
}

/** Apply the current device pixel ratio to the renderer (governor-adjustable). */
function applyPixelRatio(globe: any) {
  try {
    globe?.renderer?.()?.setPixelRatio(deviceProfile.profile.pixelRatio);
  } catch {
    /* renderer not ready yet */
  }
}

/** Great-circle distance in degrees, used for arc curvature. */
function angularDistance(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): number {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLng = (b.longitude - a.longitude) * rad;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLng / 2) ** 2;
  return (2 * Math.asin(Math.min(1, Math.sqrt(s)))) / rad;
}

const GLOBE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewW;

  void main() {
    vUv = uv;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vViewW = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const GLOBE_FRAGMENT = /* glsl */ `
  uniform sampler2D uNight;
  uniform sampler2D uTopo;
  uniform vec3 uOcean;
  uniform vec3 uCity;
  uniform vec3 uHalo;

  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewW;

  void main() {
    vec3 night = texture2D(uNight, vUv).rgb;
    float lum = dot(night, vec3(0.299, 0.587, 0.114));

    /* deep navy ocean, blue-tinted land */
    vec3 base = night * vec3(0.88, 0.96, 1.06);
    base = mix(uOcean, base, smoothstep(0.015, 0.30, lum));

    /* warm gold city lights + white hot cores */
    float warm = smoothstep(0.02, 0.20, night.r - night.b);
    base = mix(base, uCity, warm * 0.62);
    base += vec3(1.0) * smoothstep(0.55, 0.92, lum) * 0.16;

    /* faint topographic contour lines */
    float e = texture2D(uTopo, vUv).r;
    float bands = e * 24.0;
    float f = fract(bands);
    float w = max(fwidth(bands), 0.0001);
    float line = 1.0 - smoothstep(0.0, w * 2.0, min(f, 1.0 - f));
    line *= smoothstep(0.02, 0.16, e) * (1.0 - smoothstep(0.60, 0.95, e));
    base += vec3(0.30, 0.56, 0.90) * line * 0.42;

    /* blue atmospheric rim */
    float fres = pow(1.0 - clamp(dot(normalize(vNormalW), normalize(vViewW)), 0.0, 1.0), 2.3);
    base += uHalo * fres * 0.90;

    gl_FragColor = vec4(base, 1.0);
  }
`;

function createGlobeMaterial(night: THREE.Texture, topo: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uNight: { value: night },
      uTopo: { value: topo },
      uOcean: { value: new THREE.Color('#08111D') },
      uCity: { value: new THREE.Color('#FDE047') },
      uHalo: { value: new THREE.Color('#5AA9E6') },
    },
    vertexShader: GLOBE_VERTEX,
    fragmentShader: GLOBE_FRAGMENT,
  });
}

export function GlobeView() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const globeRef = useRef<AnyGlobe | null>(null);
  const popupHostRef = useRef<HTMLDivElement | null>(null);
  const calloutElRef = useRef<HTMLElement | null>(null);
  const rafRef = useRef<number>(0);
  const closeTimerRef = useRef<number>(0);
  const idleTimerRef = useRef<number>(0);
  const mousePosRef = useRef({ x: 0, y: 0 });
  const lastInteractionRef = useRef(0);
  const activePopupRef = useRef<ActivePopup>(null);

  const [activePopup, setActivePopupState] = useState<ActivePopup>(null);
  const [ready, setReady] = useState(false);

  const data = useAppData();
  const routerData = useRouterData();

  /* OPSYNTA intelligence markers + ROUTER partner coverage markers.
     Partner markers exist only where a gazetteer match is exact. */
  const markers = useMemo(() => [...store.markerViews(), ...routerStore.partnerMarkers()], [data, routerData]);
  const routes = useMemo(() => [...store.routeViews(), ...routerStore.legRouteViews()], [data, routerData]);

  /* primary lane for the transit callout: the destination closest to the
     default camera centre, so the white pin starts visible */
  const callout = useMemo(() => {
    const dests = markers.filter((m) => m.kind === 'destination');
    if (!dests.length) return null;
    const score = (m: MarkerView) =>
      angularDistance({ latitude: DEFAULT_POV.lat, longitude: DEFAULT_POV.lng }, m);
    return [...dests].sort((a, b) => score(a) - score(b))[0];
  }, [markers]);

  const allMarkers = useMemo<GlobeMarker[]>(() => {
    const list: GlobeMarker[] = [...markers];
    if (callout) {
      list.push({
        id: 'callout-pin',
        kind: 'callout',
        label: callout.label,
        latitude: callout.latitude,
        longitude: callout.longitude,
        recordIds: [],
      });
    }
    return list;
  }, [markers, callout]);

  const setActivePopup = useCallback((p: ActivePopup) => {
    activePopupRef.current = p;
    setActivePopupState(p);
  }, []);

  /* ------------------------------ popups -------------------------------- */

  const closePopup = useCallback(
    (immediate = false) => {
      window.clearTimeout(closeTimerRef.current);
      const current = activePopupRef.current;
      if (!current) return;
      if (immediate) {
        setActivePopup(null);
        return;
      }
      // smooth fade-out: mark closing, unmount after the CSS transition
      setActivePopup({ ...current, closing: true } as ActivePopup);
      closeTimerRef.current = window.setTimeout(() => {
        if ((activePopupRef.current as any)?.closing) setActivePopup(null);
      }, 220);
    },
    [setActivePopup]
  );

  const openMarkerPopup = useCallback(
    (
      kind: 'port' | 'event' | 'partner',
      markerEl: HTMLElement,
      payload: { locationId?: string; label?: string; recordId?: string; partnerKey?: string }
    ) => {
      window.clearTimeout(closeTimerRef.current);
      if (kind === 'port') {
        setActivePopup({ kind, markerEl, locationId: payload.locationId!, label: payload.label! });
        sound.play('port');
      } else if (kind === 'partner') {
        setActivePopup({ kind, markerEl, partnerKey: payload.partnerKey! });
        sound.play('port');
      } else {
        setActivePopup({ kind, markerEl, recordId: payload.recordId! });
        sound.play('alert');
      }
    },
    [setActivePopup]
  );

  /** rAF loop: keep the popup anchored to the hovered marker / cursor. */
  useEffect(() => {
    if (!activePopup || activePopup.closing) return;
    const host = popupHostRef.current;
    if (!host) return;
    const tick = () => {
      const p = activePopupRef.current;
      if (!p || p.closing) return;
      if (p.kind === 'country') {
        const { x, y } = mousePosRef.current;
        positionHost(host, x + 18, y + 18, undefined);
      } else {
        const markerEl = (p as any).markerEl as HTMLElement;
        const rect = markerEl?.getBoundingClientRect?.();
        if (!rect || rect.width === 0) {
          // marker went behind the globe — close gracefully
          closePopup(true);
          return;
        }
        positionHost(host, rect.right + 16, rect.top - 10, rect);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [activePopup, closePopup]);

  /* --------------------------- globe lifecycle ---------------------------- */

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let disposed = false;
    let cleanupFns: Array<() => void> = [];

    void (async () => {
      // Verify the tier's textures exist before wiring them in (guards
      // against a missing WebP variant leaving the scene blank forever).
      const textureUrls = await verifyTextureSet(desiredTextures);
      if (disposed) return;

      const loader = new THREE.TextureLoader();
      let nightTexture: THREE.Texture | null = null;
      let topoTexture: THREE.Texture | null = null;
      let globeMaterial: THREE.ShaderMaterial | null = null;
      try {
        [nightTexture, topoTexture] = await Promise.all([
          loader.loadAsync(textureUrls.globe),
          loader.loadAsync(textureUrls.bump),
        ]);
      } catch (err) {
        console.warn('[opsynta] globe textures failed to load:', err);
      }
      if (disposed) return;

      if (nightTexture) nightTexture.colorSpace = THREE.NoColorSpace;
      if (topoTexture) topoTexture.colorSpace = THREE.NoColorSpace;
      if (nightTexture) nightTexture.anisotropy = 4;
      if (topoTexture) topoTexture.anisotropy = 2;

      const globe: AnyGlobe = createGlobe({
        animateIn: true,
        rendererConfig: {
          // Mobile tiers skip MSAA — the capped device pixel ratio already
          // smooths edges and 4x multisampling is a large fill-rate cost.
          antialias: profile.antialias,
          powerPreference: 'high-performance',
        },
      })(el)
        .backgroundColor('rgba(0,0,0,0)')
        .showAtmosphere(true)
        .atmosphereColor('#5AA9E6')
        .atmosphereAltitude(0.24);

      if (nightTexture && topoTexture) {
        globeMaterial = createGlobeMaterial(nightTexture, topoTexture);
        globe.globeMaterial(globeMaterial);
      }

      if (disposed) {
        try {
          globeMaterial?.dispose();
          nightTexture?.dispose();
          topoTexture?.dispose();
          globe._destructor?.();
          el.innerHTML = '';
        } catch {
          /* ignore */
        }
        return;
      }
      globeRef.current = globe;
      globe.pointOfView(defaultPov(), 0);

      // Device-aware rendering resolution: cap the device pixel ratio on
      // high-density mobile screens (the library default is min(2, dpr)).
      applyPixelRatio(globe);
      const unsubscribeDpr = deviceProfile.onPixelRatioChange(() => applyPixelRatio(globeRef.current));
      fpsGovernor.start();

      const controls = globe.controls();
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.rotateSpeed = 0.7;
      controls.zoomSpeed = 0.9;
      controls.minDistance = 150;
      controls.maxDistance = 620;
      controls.autoRotate = true;
      controls.autoRotateSpeed = 0.35;

      /* Country layer — merged per-country geometry (one cap mesh + one border
         line set per country) via globe.gl's custom-layer API. This replaces
         the built-in polygons layer, which created ~3,000 separate scene
         objects (~7,500 draw calls per frame). Hover behaviour is identical:
         the raycast still resolves to the country feature. */
      let countryLayer: ReturnType<typeof attachCountryLayer> | null = null;
      loadCountries().then((countries) => {
        if (disposed || !globeRef.current) return;
        const handleHover = (feature: any) => {
          if (!feature) {
            closePopup();
            return;
          }
          const props = feature.properties || {};
          let code = props.ISO_A2;
          if (!code || code === '-99') code = props.ISO_A3_EH?.slice(0, 2);
          const name = props.ADMIN || props.NAME || 'Unknown';
          if (!code || code === '-99') return; // no reliable code — do not guess
          window.clearTimeout(closeTimerRef.current);
          if (activePopupRef.current?.kind === 'country' && (activePopupRef.current as any).code === code) return;
          setActivePopup({ kind: 'country', code, name, mouseX: 0, mouseY: 0 });
          sound.play('country');
        };
        countryLayer = attachCountryLayer(globeRef.current, countries, profile.polygonCurvatureResolution, handleHover);
        setReady(true);
      }).catch((err) => {
        console.warn('[opsynta] country layer failed to load:', err);
        setReady(true); // keep markers/arcs working even without country hover
      });

      /* Idle auto-rotation management */
      const markInteraction = () => {
        lastInteractionRef.current = performance.now();
        const c = globeRef.current?.controls?.();
        if (c) c.autoRotate = false;
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = window.setTimeout(() => {
          const cc = globeRef.current?.controls?.();
          if (cc && !activePopupRef.current) cc.autoRotate = true;
        }, IDLE_RESUME_MS);
      };
      el.addEventListener('pointerdown', markInteraction);
      el.addEventListener('wheel', markInteraction, { passive: true });
      el.addEventListener('touchstart', markInteraction, { passive: true });

      const onMouseMove = (e: MouseEvent) => {
        mousePosRef.current = { x: e.clientX, y: e.clientY };
      };
      window.addEventListener('mousemove', onMouseMove);

      const onResetView = () => {
        closePopup(true);
        globeRef.current?.pointOfView(defaultPov(), 900);
        const c = globeRef.current?.controls?.();
        if (c) c.autoRotate = true;
      };
      window.addEventListener('opsynta:reset-view', onResetView as EventListener);

      /* Shared view events (consumed by both 3D and 2D views) */
      const clampAlt = (alt: number) => Math.min(7.2, Math.max(0.45, alt));
      const onZoomIn = () => {
        const pov = globeRef.current?.pointOfView?.();
        if (pov) globeRef.current?.pointOfView({ ...pov, altitude: clampAlt(pov.altitude * 0.62) }, 320);
      };
      const onZoomOut = () => {
        const pov = globeRef.current?.pointOfView?.();
        if (pov) globeRef.current?.pointOfView({ ...pov, altitude: clampAlt(pov.altitude * 1.6) }, 320);
      };
      window.addEventListener('opsynta:zoom-in', onZoomIn);
      window.addEventListener('opsynta:zoom-out', onZoomOut);

      const onFocusLocation = (e: Event) => {
        const d = (e as CustomEvent).detail;
        if (typeof d?.lat !== 'number' || typeof d?.lng !== 'number') return;
        closePopup(true);
        globeRef.current?.pointOfView({ lat: d.lat, lng: d.lng, altitude: 1.15 }, 1100);
        const c = globeRef.current?.controls?.();
        if (c) c.autoRotate = false; // hold still while inspecting the target
      };
      window.addEventListener('opsynta:focus-location', onFocusLocation as EventListener);

      /* Broadcast the camera POV (lat/lng) for the coordinates readout */
      let lastPovSent = 0;
      const emitPov = () => {
        const now = performance.now();
        if (now - lastPovSent < 160) return;
        lastPovSent = now;
        const pov = globeRef.current?.pointOfView?.();
        if (pov) window.dispatchEvent(new CustomEvent('opsynta:pov', { detail: { lat: pov.lat, lng: pov.lng } }));
      };
      controls.addEventListener('change', emitPov);

      const onResize = () => {
        if (!containerRef.current) return;
        const w = containerRef.current.clientWidth;
        const h = containerRef.current.clientHeight;
        globeRef.current?.width(w).height(h);
        applyPixelRatio(globeRef.current); // DPR can change on rotate / fold
      };
      onResize();
      window.addEventListener('resize', onResize);

      /* Stop all rendering work while the tab is hidden (mobile battery/GPU). */
      const onVisibility = () => {
        const g = globeRef.current;
        if (!g) return;
        if (document.hidden) {
          g.pauseAnimation();
        } else {
          g.resumeAnimation();
        }
      };
      document.addEventListener('visibilitychange', onVisibility);

      if (disposed) {
        try {
          globeMaterial?.dispose();
          nightTexture?.dispose();
          topoTexture?.dispose();
          globe._destructor?.();
          el.innerHTML = '';
        } catch {
          /* ignore */
        }
        return;
      }

      cleanupFns.push(() => {
        controls.removeEventListener('change', emitPov);
        window.removeEventListener('opsynta:zoom-in', onZoomIn);
        window.removeEventListener('opsynta:zoom-out', onZoomOut);
        window.removeEventListener('opsynta:focus-location', onFocusLocation as EventListener);
        document.removeEventListener('visibilitychange', onVisibility);
        window.removeEventListener('resize', onResize);
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('opsynta:reset-view', onResetView as EventListener);
        el.removeEventListener('pointerdown', markInteraction);
        el.removeEventListener('wheel', markInteraction);
        el.removeEventListener('touchstart', markInteraction);
        window.clearTimeout(idleTimerRef.current);
        cancelAnimationFrame(rafRef.current);
        fpsGovernor.stop();
        unsubscribeDpr();
        try {
          countryLayer?.dispose();
          // free the merged country geometry GPU buffers before teardown
          disposeCountryGeometry(globeRef.current);
          globeRef.current?._destructor?.();
          globeMaterial?.dispose();
          nightTexture?.dispose();
          topoTexture?.dispose();
        } catch { /* ignore */ }
        globeRef.current = null;
        calloutElRef.current = null;
        el.innerHTML = '';
      });
    })();

    return () => {
      disposed = true;
      cleanupFns.forEach((fn) => fn());
      cleanupFns = [];
      el.innerHTML = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ------------------------------ markers -------------------------------- */

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe || !ready) return;

    const buildMarker = (m: GlobeMarker): HTMLElement => {
      const root = document.createElement('div');
      // In the dense Europe band, stack the label under the dot so nearby
      // ports (e.g. Rotterdam / Frankfurt) do not collide horizontally.
      const europeBand = m.latitude >= 49 && m.latitude <= 51.2;
      root.dataset.markerId = m.id;

      if (m.kind === 'callout') {
        root.className = 'marker marker-callout';
        root.innerHTML = `<span class="pin-halo"></span><span class="pin-core"></span>`;
        calloutElRef.current = root;
        return root;
      }

      root.className = `marker marker-${m.kind}${europeBand ? ' label-under' : ''}`;

      if (m.kind === 'alert') {
        root.innerHTML = `
          <span class="marker-x"><i></i><i></i></span>
          <span class="marker-ring"></span>
          <span class="marker-ring ring-late"></span>
          <span class="marker-label">${escapeHtml(shortLabel(m.label))}</span>`;
      } else {
        root.innerHTML = `
          <span class="marker-dot"></span>
          <span class="marker-ring"></span>
          ${
            m.kind === 'destination'
              ? `<span class="marker-label">${escapeHtml(shortLabel(m.label))}${
                  m.recordIds.length > 1 ? `<i class="count">${m.recordIds.length}</i>` : ''
                }</span>`
              : `<span class="marker-label">${escapeHtml(shortLabel(m.label))}</span>`
          }`;
      }

      root.addEventListener('mouseenter', () => {
        root.classList.add('hover');
        if (m.kind === 'partner') {
          openMarkerPopup('partner', root, { partnerKey: m.partnerKey });
        } else if (m.kind === 'destination' || m.kind === 'info') {
          openMarkerPopup('port', root, { locationId: m.id.replace(/^(dest-|info-)/, ''), label: m.label });
        } else {
          openMarkerPopup('event', root, { recordId: m.recordIds[0] });
        }
      });
      root.addEventListener('mouseleave', () => {
        root.classList.remove('hover');
        closePopup();
      });

      return root;
    };

    globe
      .htmlElementsData(allMarkers)
      .htmlLat((m: GlobeMarker) => m.latitude)
      .htmlLng((m: GlobeMarker) => m.longitude)
      .htmlAltitude(0.012)
      .htmlTransitionDuration(250)
      .htmlElement((m: GlobeMarker) => buildMarker(m));

    /* Active label declutter (Section 3B: avoid visual clutter when many
       markers exist). Every ~400ms, labels of visible markers are tested for
       2D collisions; lower-priority labels are hidden until the camera zooms
       or rotates them apart. Alerts rank first, then destinations. */
    const declutterLabels = () => {
      const container = containerRef.current;
      if (!container) return;
      const els = Array.from(container.querySelectorAll('.marker')) as HTMLElement[];
      const priority = (el: HTMLElement) => {
        if (el.classList.contains('marker-alert')) return 0;
        if (el.classList.contains('marker-destination')) return 1;
        return 2;
      };
      els.sort((a, b) => priority(a) - priority(b));
      const shown: DOMRect[] = [];
      for (const el of els) {
        const label = el.querySelector<HTMLElement>('.marker-label');
        if (!label) continue; // info / callout markers manage their own label
        const markerRect = el.getBoundingClientRect();
        if (markerRect.width === 0 || markerRect.height === 0) {
          label.style.display = ''; // behind the globe — globe.gl hides the whole element
          continue;
        }
        // Restore first so a previously hidden label can be measured again;
        // hidden labels have a zero rect and would never recover otherwise.
        label.style.display = '';
        const r = label.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        const collides = shown.some((s) => !(s.right < r.left || r.right < s.left || s.bottom < r.top || r.bottom < s.top));
        if (collides && !el.classList.contains('hover')) {
          label.style.display = 'none';
        } else if (!collides) {
          shown.push(r);
        }
      }
    };
    // Self-scheduling declutter (Section 3B: avoid visual clutter when many
    // markers exist). Runs at most every ~900ms and only while mounted, so
    // the per-tick getBoundingClientRect scans do not run continuously.
    let declutterTimer: number | null = null;
    const declutterLoop = () => {
      declutterLabels();
      declutterTimer = window.setTimeout(declutterLoop, 900);
    };
    declutterTimer = window.setTimeout(declutterLoop, 900);

    return () => {
      if (declutterTimer !== null) window.clearTimeout(declutterTimer);
      // globe.gl keeps element references; clear the layer data on re-run
      if (globeRef.current) globeRef.current.htmlElementsData([]);
      calloutElRef.current = null;
    };
  }, [allMarkers, ready, openMarkerPopup, closePopup]);

  /* --------- broadcast the callout pin's screen position (leader line) ------ */

  useEffect(() => {
    if (!ready) return;
    let raf = 0;
    let last = 0;
    const tick = (t: number) => {
      if (t - last > 32) {
        last = t;
        const el = calloutElRef.current;
        // Only broadcast the pin position while a callout element exists;
        // with no callout the loop would spam pin-screen events for nothing.
        if (el) {
          const rect = el.getBoundingClientRect();
          window.dispatchEvent(
            new CustomEvent('opsynta:pin-screen', {
              detail: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, visible: rect.width > 0 && rect.height > 0 },
            })
          );
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.dispatchEvent(new CustomEvent('opsynta:pin-screen', { detail: { visible: false } }));
    };
  }, [ready]);

  /* -------------------------------- arcs ---------------------------------- */

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe || !ready) return;

    globe
      .arcsData(routes)
      .arcStartLat((r: RouteView) => r.startLat)
      .arcStartLng((r: RouteView) => r.startLng)
      .arcEndLat((r: RouteView) => r.endLat)
      .arcEndLng((r: RouteView) => r.endLng)
      // Thin contour-like routes: blue → sky for sea, amber → gold for air.
      // ROUTER legs colour by state: planned = muted gray, at-risk = amber,
      // completed = dim green; confirmed/in-progress keep the sea blue.
      .arcColor((r: RouteView) => {
        if (r.kind === 'leg') {
          if (r.status === 'AT_RISK') return ['rgba(255, 176, 51, 0.5)', 'rgba(255, 176, 51, 0.95)'];
          if (r.status === 'COMPLETED') return ['rgba(147, 220, 115, 0.35)', 'rgba(147, 220, 115, 0.7)'];
          if (r.status === 'PROPOSED' || r.status === 'AWAITING_PARTY_CONFIRMATION')
            return ['rgba(138, 143, 163, 0.4)', 'rgba(138, 143, 163, 0.8)'];
        }
        return r.mode === 'air'
          ? ['rgba(244, 196, 78, 0.45)', 'rgba(253, 224, 71, 0.92)']
          : ['rgba(76, 110, 245, 0.45)', 'rgba(56, 189, 248, 0.92)'];
      })
      .arcStroke((r: RouteView) => (r.mode === 'air' ? 0.3 : 0.38))
      // Device-aware arc detail: fewer curve/tube segments on mobile tiers
      .arcCurveResolution(profile.arcCurveResolution)
      .arcCircularResolution(profile.arcCircularResolution)
      .arcDashLength((r: RouteView) => (r.status === 'PROPOSED' || r.status === 'AWAITING_PARTY_CONFIRMATION' ? 0.16 : 0.34))
      .arcDashGap(0.5)
      .arcDashAnimateTime((r: RouteView) => (r.mode === 'air' ? 1600 : 3400))
      .arcAltitude((r: RouteView) => {
        const dist = angularDistance(
          { latitude: r.startLat, longitude: r.startLng },
          { latitude: r.endLat, longitude: r.endLng }
        );
        return Math.min(0.42, 0.1 + dist / 320);
      });

    return () => {
      if (globeRef.current) globeRef.current.arcsData([]);
    };
  }, [routes, ready]);

  /* ------------------------------ rendering ------------------------------ */

  return (
    <div className="globe-stage">
      <div ref={containerRef} className="globe-container" />
      <div
        ref={popupHostRef}
        className={`popup-host ${
          activePopup && !activePopup.closing ? 'popup-open' : 'popup-closing'
        } ${activePopup?.kind ?? 'none'}`}
        onMouseEnter={() => window.clearTimeout(closeTimerRef.current)}
        onMouseLeave={() => closePopup()}
      >
        {activePopup?.kind === 'port' && (
          <PortPopup locationId={activePopup.locationId} label={activePopup.label} />
        )}
        {activePopup?.kind === 'country' && <CountryPopup code={activePopup.code} name={activePopup.name} />}
        {activePopup?.kind === 'event' && <EventPopup recordId={activePopup.recordId} />}
        {activePopup?.kind === 'partner' && <PartnerPopup partnerKey={activePopup.partnerKey} />}
      </div>
    </div>
  );
}

/* ------------------------------- helpers --------------------------------- */

function positionHost(host: HTMLElement, x: number, y: number, anchorRect?: DOMRect) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const w = host.offsetWidth || 300;
  const h = host.offsetHeight || 240;
  let left = x;
  let top = y;

  if (anchorRect) {
    // Prefer the right side of the marker; flip to the left when it would
    // run off-screen (or cover the legend column).
    if (left + w > vw - 12) {
      left = anchorRect.left - w - 16;
      if (left < 12) left = Math.max(12, vw - w - 12);
    }
    if (top + h > vh - 12) top = Math.max(12, vh - h - 12);
    if (top < 12) top = 12;
  } else {
    // cursor-following (country) popups: keep inside the viewport
    if (left + w > vw - 12) left = Math.max(12, vw - w - 12);
    if (top + h > vh - 12) top = Math.max(12, vh - h - 12);
    if (left < 12) left = 12;
    if (top < 12) top = 12;
  }
  host.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
}

function shortLabel(label: string): string {
  // Keep labels short so the globe stays clean:
  // "Frankfurt Airport" → "Frankfurt", "Montreal port" → "Montreal",
  // "Strait of Hormuz — Maritime Alert (demo)" → "Hormuz"
  const cleaned = label
    .replace(/\s*\(demo\)/i, '')
    .replace(/\s*—.*$/, '')
    .replace(/\s*(international|intercontinental)\b/ig, '')
    .replace(/\s*airport\b/ig, '')
    .replace(/\s+port$/i, '')
    .replace(/\s*\(.*\)\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
