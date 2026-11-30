import type { RouteSummary } from '../models/route.model';
import { normalizeText, searchRoutes } from './route-search';

const route = (
  id: string,
  code: string,
  name: string,
  type: RouteSummary['type'] = 'BUS',
): RouteSummary => ({
  id,
  code,
  type,
  name,
  fare: 0.2,
  specialFare: null,
  color: '#000',
  priority: false,
});

const ROUTES = [
  route('bus-88-a', '88-A', 'Hospital Regional – Centro – Terminal – Prados – Las Unidas'),
  route('bus-88-b', '88-B', 'Col. Villa Satélite – Hospital – Centro – La Coquera'),
  route('bus-90-b', '90-B', 'Col. Ciudad Pacífica – Centro – La Pradera – El Papalón'),
  route('micro-90-b', '90-B', 'Col. Ciudad Pacífica – Centro – La Pradera', 'MICROBUS'),
  route('micro-4', '4', 'Ciudad Toledo – El Molino – Centro', 'MICROBUS'),
  route('bus-94', '94', 'Col. La Presita – Centro – El Zamorán'),
];
const ids = (query: string) => searchRoutes(ROUTES, query).map((r) => r.id);

describe('searchRoutes', () => {
  it('encuentra "Ruta 88" aunque se escriba la palabra ruta', () => {
    expect(ids('Ruta 88')).toEqual(['bus-88-a', 'bus-88-b']);
  });

  it('acepta el código con o sin guion y con espacios', () => {
    expect(ids('88-A')).toEqual(['bus-88-a']);
    expect(ids('88a')).toEqual(['bus-88-a']);
    expect(ids('ruta 88 a')).toEqual(['bus-88-a']);
  });

  it('pone primero la coincidencia exacta del número', () => {
    expect(ids('9')[0]).toBe('bus-90-b');
    expect(ids('94')).toEqual(['bus-94']);
  });

  it('filtra por tipo con micro o bus', () => {
    expect(ids('micro 90b')).toEqual(['micro-90-b']);
    expect(ids('bus 90-b')).toEqual(['bus-90-b']);
    expect(ids('micro')).toEqual(['micro-90-b', 'micro-4']);
  });

  it('busca por lugares del nombre sin importar tildes ni mayúsculas', () => {
    expect(ids('satelite')).toEqual(['bus-88-b']);
    expect(ids('ZAMORAN')).toEqual(['bus-94']);
    expect(ids('ciudad toledo')).toEqual(['micro-4']);
  });

  it('no devuelve nada cuando no hay coincidencias', () => {
    expect(ids('ruta 300')).toEqual([]);
    expect(ids('ruta')).toEqual([]);
  });

  it('normaliza texto', () => {
    expect(normalizeText('  Pacífica   Á ')).toBe('pacifica a');
  });
});
