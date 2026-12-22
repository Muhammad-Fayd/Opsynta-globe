/**
 * countryLayer — the country polygons rendered as ONE merged mesh per country
 * (plus one merged border LineSegments per country) through globe.gl's public
 * custom-layer API, instead of the built-in polygons layer which creates a
 * separate mesh per polygon part (1,512 cap meshes + 1,512 stroke objects and
 * ~7,500 draw calls per frame in the built-in layer).
 *
 * Country hover keeps working exactly as before: raycast hits the country's
 * merged mesh and globe.gl calls onCustomLayerHover with the country feature.
 * Materials are shared (2 for the whole world), geometries are merged with
 * BufferGeometryUtils — so the whole layer costs ~2 draw calls per country
 * part of ~482 total, and the raycast tests only the country actually under
 * the cursor instead of every polygon part on Earth.
 *
 * Geometry is built at globe radius and the object is scaled by (1 + alt),
 * mirroring how the built-in layer applies polygonAltitude. Sides are not
 * generated at all (the old layer drew invisible-from-center side walls,
 * which was pure wasted vertices — visible caps only now).
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import ConicPolygonGeometry from 'three-conic-polygon-geometry';
import GeoJsonGeometry from 'three-geojson-geometry';

export interface CountryFeature {
  type: 'Feature';
  properties: {
    ADMIN?: string;
    NAME?: string;
    ISO_A2?: string;
    ISO_A3_EH?: string;
    [k: string]: unknown;
  };
  geometry: { type: 'Polygon' | 'MultiPolygon'; coordinates: number[][][] | number[][][][] };
}

export interface CountryLayerHandle {
  setHoverHandler(handler: (feature: CountryFeature | null) => void): void;
  dispose(): void;
}

const CAP_COLOR = 0x112347; // rgba(17, 35, 71) as in the original layer
const CAP_OPACITY = 0.28;
const STROKE_COLOR = 0x7aa8ff; // rgba(122, 168, 255)
const STROKE_OPACITY = 0.22;
const POLYGON_ALTITUDE = 0.006;

/** Load the simplified world polygons; falls back to the full-resolution set. */
export async function loadCountries(): Promise<CountryFeature[]> {
  const urls = ['/countries-50m-simple.geojson', '/countries-50m.geojson'];
  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const gj = await res.json();
      const feats: CountryFeature[] = (gj.features || []).filter(
        (f: CountryFeature) => f.properties?.ISO_A2 !== 'AQ'
      );
      if (feats.length) return feats;
    } catch {
      /* try the next candidate */
    }
  }
  return [];
}

/**
 * Build one country object: merged cap mesh + merged border lines.
 * `curvature` is the spherical subdivision step in degrees (5 = desktop,
 * 8-10 = mobile tiers).
 */
function buildCountryObject(feature: CountryFeature, curvature: number): THREE.Object3D {
  const g = feature.geometry;
  const parts: number[][][][] = g.type === 'Polygon' ? [g.coordinates as number[][][]] : (g.coordinates as number[][][][]);

  const capGeos: THREE.BufferGeometry[] = [];
  const strokeGeos: THREE.BufferGeometry[] = [];
  for (const coords of parts) {
    try {
      capGeos.push(
        new ConicPolygonGeometry(coords, 100, 100, false, true, false, curvature)
      );
    } catch {
      /* skip a malformed part rather than break the whole layer */
      continue;
    }
    try {
      strokeGeos.push(
        new GeoJsonGeometry({ type: 'Polygon', coordinates: coords } as any, 100, curvature)
      );
    } catch {
      /* border lines are cosmetic — ignore failures */
    }
  }
  if (!capGeos.length) return new THREE.Group(); // degenerate country: nothing to draw

  const group = new THREE.Group();

  const capGeo = capGeos.length === 1 ? capGeos[0] : mergeGeometries(capGeos, false)!;
  const capMat = COUNTRY_MATERIALS.cap;
  const capMesh = new THREE.Mesh(capGeo, capMat);
  group.add(capMesh);

  if (strokeGeos.length) {
    const strokeGeo =
      strokeGeos.length === 1 ? strokeGeos[0] : mergeGeometries(strokeGeos, false)!;
    const stroke = new THREE.LineSegments(strokeGeo, COUNTRY_MATERIALS.stroke);
    stroke.scale.setScalar(1 + 1e-4); // keep the border just above the cap
    group.add(stroke);
  }

  // Track everything for disposal on teardown.
  (group as any).__opsyntaGeometries = [...capGeos, ...strokeGeos];

  group.scale.setScalar(1 + POLYGON_ALTITUDE);
  return group;
}

/** Shared materials for the whole layer — two materials for the whole world. */
const COUNTRY_MATERIALS = {
  cap: new THREE.MeshLambertMaterial({
    color: CAP_COLOR,
    transparent: true,
    opacity: CAP_OPACITY,
  }),
  stroke: new THREE.LineBasicMaterial({
    color: STROKE_COLOR,
    transparent: true,
    opacity: STROKE_OPACITY,
  }),
};

/**
 * Attach the merged country layer to a globe.gl instance.
 * Returns a handle for hover wiring and disposal.
 */
export function attachCountryLayer(
  globe: any,
  features: CountryFeature[],
  curvature: number,
  onHover: (feature: CountryFeature | null) => void
): CountryLayerHandle {
  let currentHandler = onHover;

  globe
    .customLayerData(features)
    .customLayerLabel(() => '') // no tooltips; hover popups come from onCustomLayerHover
    .customThreeObject((feature: CountryFeature) => buildCountryObject(feature, curvature))
    .onCustomLayerHover((feature: CountryFeature | null, prev: CountryFeature | null) => {
      // Same semantics as the old onPolygonHover(null) on leave.
      if (!feature) {
        if (prev) currentHandler(null);
        return;
      }
      currentHandler(feature);
    });

  return {
    setHoverHandler(handler: (feature: CountryFeature | null) => void) {
      currentHandler = handler;
    },
    dispose() {
      try {
        globe.customLayerData([]).onCustomLayerHover(() => {});
      } catch {
        /* globe already torn down */
      }
    },
  };
}

/**
 * Dispose every merged geometry that belongs to the country layer.
 * Call on unmount; scene traversal covers all built country groups.
 */
export function disposeCountryGeometry(globe: any) {
  try {
    const scene = globe?.scene?.();
    scene?.traverse?.((obj: any) => {
      const geos = obj?.__opsyntaGeometries as THREE.BufferGeometry[] | undefined;
      if (geos) geos.forEach((gg) => gg.dispose());
    });
  } catch {
    /* best effort */
  }
}
