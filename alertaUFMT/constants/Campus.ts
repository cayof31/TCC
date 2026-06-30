// Geometria dos campi UFMT (espelha os polígonos WKT do backend em ReportController.ts).
// Usada para: validação client-side do geofencing (RN03), filtro por localização
// e navegação rápida (botões "Pontal" / "Barra") no mapa.

export type LatLng = { latitude: number; longitude: number };

export type CampusId = 'Pontal' | 'Barra';

export interface Campus {
  id: CampusId;
  label: string;
  polygon: LatLng[];
  region: {
    latitude: number;
    longitude: number;
    latitudeDelta: number;
    longitudeDelta: number;
  };
}

// Vértices na ordem do WKT do backend (lá em "longitude latitude").
export const CAMPI: Campus[] = [
  {
    id: 'Barra',
    label: 'Barra do Garças',
    polygon: [
      { longitude: -52.31522910280745, latitude: -15.871781642550669 },
      { longitude: -52.31448909192674, latitude: -15.87671508399955 },
      { longitude: -52.31374908104602, latitude: -15.877525040453504 },
      { longitude: -52.31313665824819, latitude: -15.877770481160217 },
      { longitude: -52.30936005099489, latitude: -15.87791774544071 },
      { longitude: -52.309053839595975, latitude: -15.871904366439798 },
    ],
    region: {
      latitude: -15.874849,
      longitude: -52.312141,
      latitudeDelta: 0.012,
      longitudeDelta: 0.012,
    },
  },
  {
    id: 'Pontal',
    label: 'Pontal do Araguaia',
    polygon: [
      { longitude: -52.2721508697119, latitude: -15.917630298845435 },
      { longitude: -52.27799440390789, latitude: -15.921814187685447 },
      { longitude: -52.280597200798674, latitude: -15.918440090583015 },
      { longitude: -52.274587802099795, latitude: -15.914035274860014 },
    ],
    region: {
      latitude: -15.917925,
      longitude: -52.276374,
      latitudeDelta: 0.012,
      longitudeDelta: 0.012,
    },
  },
];

// Região inicial do mapa (Campus Barra do Garças, sede do projeto).
export const DEFAULT_REGION = CAMPI[0].region;

// Ray-casting: testa se um ponto está dentro de um polígono.
function pointInPolygon(point: LatLng, polygon: LatLng[]): boolean {
  const { latitude: y, longitude: x } = point;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].longitude;
    const yi = polygon[i].latitude;
    const xj = polygon[j].longitude;
    const yj = polygon[j].latitude;

    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

// Retorna o campus que contém a coordenada, ou null se estiver fora de ambos.
export function classifyCampus(point: LatLng): CampusId | null {
  for (const campus of CAMPI) {
    if (pointInPolygon(point, campus.polygon)) return campus.id;
  }
  return null;
}

// RN03 (camada client-side): a coordenada está dentro de algum campus?
export function isInsideAnyCampus(point: LatLng): boolean {
  return classifyCampus(point) !== null;
}
