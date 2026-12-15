import { describe, expect, it } from 'vitest';
import {
	formatAddress,
	isStale,
	latestUpdate,
	levelOf,
	mergeParkings,
	normalizeWeb,
	parseApiDate,
	sortByName,
	directionsUrl,
	sortByDistance,
	distanceMeters,
	formatDistance,
	type LiveParkingDto,
	type ParkingInfoDto
} from './parkings';

const live: LiveParkingDto[] = [
	{
		fechahora: '2026-12-13 23:13:00',
		plazaslibres: 251,
		id_parking: 4756,
		totalplazas: 463,
		ocupacion: 46,
		lon: -8.71871,
		id: 1,
		nombre: 'Parking Urzáiz',
		lat: 42.23542
	},
	{
		fechahora: '2026-12-13 23:10:00',
		plazaslibres: 933,
		id_parking: 4483,
		totalplazas: 1074,
		ocupacion: 14,
		lon: -8.71,
		id: 10,
		nombre: 'Parking Vialia Interior',
		lat: 42.23
	}
];

const info: ParkingInfoDto[] = [
	{
		id: 4756,
		nombre: 'Urzáiz',
		lat: 42.2354,
		lon: -8.7187,
		calle: 'RUA URZAIZ',
		numero: 0,
		codigo_postal: '36201',
		telefono: '986000000',
		web: 'www.example.com'
	},
	{ id: 4483, nombre: 'Parking Vialia Estación de Vigo (interior)', lat: 42.23, lon: -8.71 },
	{ id: 4750, nombre: 'Alcampo II (Avda. Madrid)', lat: 42.21, lon: -8.7, calle: 'AVDA MADRID' }
];

describe('parseApiDate', () => {
	it('entiende el formato del Concello (también en Safari)', () => {
		const d = parseApiDate('2026-12-13 23:13:00');
		expect(d).not.toBeNull();
		expect(d!.getFullYear()).toBe(2026);
		expect(d!.getHours()).toBe(23);
		expect(d!.getMinutes()).toBe(13);
	});

	it('devuelve null con valores raros', () => {
		expect(parseApiDate(undefined)).toBeNull();
		expect(parseApiDate('')).toBeNull();
		expect(parseApiDate('ayer')).toBeNull();
		expect(parseApiDate('2026-13-45 99:99:00')).toBeNull();
	});
});

describe('mergeParkings', () => {
	it('junta cada parking en tiempo real con su ficha sin duplicarlo', () => {
		const merged = mergeParkings(live, info);
		expect(merged).toHaveLength(3);

		const urzaiz = merged.find((p) => p.id === 4756)!;
		expect(urzaiz.name).toBe('Parking Urzáiz');
		expect(urzaiz.live).toMatchObject({ free: 251, total: 463, occupancy: 46 });
		expect(urzaiz.address).toBe('Rúa Urzáiz, 36201');
		expect(urzaiz.web).toBe('https://www.example.com');

		const vialia = merged.filter((p) => p.name.toLowerCase().includes('vialia'));
		expect(vialia).toHaveLength(1);

		expect(merged.find((p) => p.id === 4750)!.live).toBeNull();
	});

	it('mantiene los parkings en tiempo real que no están en el listado', () => {
		const merged = mergeParkings(live, []);
		expect(merged).toHaveLength(2);
		expect(merged.every((p) => p.live)).toBe(true);
	});

	it('funciona aunque falle el listado general o la ocupación', () => {
		expect(mergeParkings([], info)).toHaveLength(3);
		expect(mergeParkings([], [])).toHaveLength(0);
	});

	it('un parking nuevo en el feed en tiempo real aparece con su ficha', () => {
		const nuevo = { ...live[0], id_parking: 4750, nombre: 'Parking Alcampo II', id: 99 };
		const merged = mergeParkings([...live, nuevo], info);
		expect(merged.find((p) => p.id === 4750)).toMatchObject({
			name: 'Parking Alcampo II',
			address: 'Avenida Madrid',
			live: { free: 251 }
		});
	});

	it('un parking que deja de publicar pasa a «sin datos»', () => {
		const merged = mergeParkings([live[1]], info);
		expect(merged.find((p) => p.id === 4756)!.live).toBeNull();
		expect(merged.find((p) => p.id === 4483)!.live).not.toBeNull();
	});

	it('una lectura congelada hace horas se trata como «sin datos»', () => {
		const congelado = { ...live[0], fechahora: '2026-12-13 19:00:00' };
		const merged = mergeParkings([congelado, live[1]], info);
		expect(merged.find((p) => p.id === 4756)!.live).toBeNull();
		expect(merged.find((p) => p.id === 4483)!.live).not.toBeNull();

		// Con una hora de retraso aún se muestra (y la tarjeta avisa de que no se actualiza)
		const atrasado = { ...live[0], fechahora: '2026-12-13 22:30:00' };
		expect(
			mergeParkings([atrasado, live[1]], info).find((p) => p.id === 4756)!.live
		).not.toBeNull();
	});

	it('si todos están igual de atrasados no se esconde ninguno', () => {
		const viejos = live.map((l) => ({ ...l, fechahora: '2026-12-10 08:00:00' }));
		expect(mergeParkings(viejos, info).filter((p) => p.live)).toHaveLength(2);
	});

	it('acota valores imposibles', () => {
		const [p] = mergeParkings([{ ...live[0], plazaslibres: -5, ocupacion: 120 }], []);
		expect(p.live).toMatchObject({ free: 0, occupancy: 100 });
	});
});

describe('formatAddress / normalizeWeb', () => {
	it('da formato a la dirección', () => {
		expect(
			formatAddress({ id: 1, nombre: 'x', lat: 0, lon: 0, calle: 'RUA GROVE (O)', numero: 1 })
		).toBe('Rúa O Grove, 1');
		expect(formatAddress({ id: 1, nombre: 'x', lat: 0, lon: 0 })).toBeNull();
		expect(
			formatAddress({ id: 1, nombre: 'x', lat: 0, lon: 0, calle: 'RUA JENARO DE LA FUENTE' })
		).toBe('Rúa Jenaro de la Fuente');
		expect(
			formatAddress({ id: 1, nombre: 'x', lat: 0, lon: 0, calle: 'SRUA POLICARPO SANZ' })
		).toBe('Rúa Policarpo Sanz');
	});

	it('pone el artículo delante, las tildes y el tipo de vía entero', () => {
		const f = (calle: string, numero?: number, codigo_postal?: string) =>
			formatAddress({ id: 1, nombre: 'x', lat: 0, lon: 0, calle, numero, codigo_postal });
		expect(f('RUA MIRADOIRO (DO)', 2, '36210')).toBe('Rúa do Miradoiro, 2, 36210');
		expect(f('PRAZA PRAZA DO REI', 0, '36202')).toBe('Praza do Rei, 36202');
		expect(f('AVDA GARCIA BARBON', 54)).toBe('Avenida García Barbón, 54');
		expect(f('RUA MONTERO RIOS')).toBe('Rúa Montero Ríos');
		expect(f('AVDA GRAN VIA', 25)).toBe('Avenida Gran Vía, 25');
		// La primera palabra no se toca: "Vía" solo lleva tilde como nombre
		expect(f('PRAZA ESTACION')).toBe('Praza Estación');
	});

	it('añade https a la web', () => {
		expect(normalizeWeb('www.alcampo.es')).toBe('https://www.alcampo.es');
		expect(normalizeWeb('http://x.es')).toBe('http://x.es');
		expect(normalizeWeb('')).toBeNull();
	});
});

describe('levelOf', () => {
	const at = (occupancy: number, free = 10) => ({ free, total: 100, occupancy, updatedAt: null });
	it('clasifica la ocupación', () => {
		expect(levelOf(null)).toBe('unknown');
		expect(levelOf(at(20))).toBe('free');
		expect(levelOf(at(70))).toBe('busy');
		expect(levelOf(at(90))).toBe('almost-full');
		expect(levelOf(at(99))).toBe('full');
		expect(levelOf(at(50, 0))).toBe('full');
	});
});

describe('latestUpdate / isStale', () => {
	it('coge la lectura más reciente', () => {
		const latest = latestUpdate(mergeParkings(live, info));
		expect(latest?.getMinutes()).toBe(13);
	});

	it('avisa cuando los datos llevan tiempo sin actualizarse', () => {
		const now = new Date('2026-12-13T23:30:00');
		expect(isStale(new Date('2026-12-13T23:13:00'), now)).toBe(false);
		expect(isStale(new Date('2026-12-13T22:00:00'), now)).toBe(true);
		expect(isStale(null, now)).toBe(false);
	});
});

describe('sortByName', () => {
	it('ordena por nombre', () => {
		const merged = mergeParkings(live, info);
		expect(sortByName(merged).map((p) => p.id)).toEqual([4750, 4756, 4483]);
	});
});

describe('cercanía', () => {
	// Porta do Sol y la estación de Vialia: unos 830 m en línea recta
	const portaDoSol = { lat: 42.23781, lon: -8.72242 };
	const vialia = { lat: 42.23395, lon: -8.71339 };

	it('calcula la distancia en línea recta', () => {
		expect(distanceMeters(portaDoSol, vialia)).toBeGreaterThan(800);
		expect(distanceMeters(portaDoSol, vialia)).toBeLessThan(860);
		expect(distanceMeters(vialia, vialia)).toBe(0);
	});

	it('ordena de más cerca a más lejos y deja al final los que no tienen coordenadas', () => {
		const merged = mergeParkings(live, info);
		const urzaiz = { lat: 42.2354, lon: -8.7187 };
		expect(sortByDistance(merged, urzaiz).map((p) => p.id)).toEqual([4756, 4483, 4750]);

		const withoutCoords = { ...merged[0], id: 1, lat: NaN, lon: NaN };
		expect(sortByDistance([withoutCoords, ...merged], urzaiz).at(-1)?.id).toBe(1);
	});

	it('formatea la distancia según el idioma', () => {
		expect(formatDistance(3, 'es-ES')).toBe('10 m');
		expect(formatDistance(648, 'es-ES')).toBe('650 m');
		expect(formatDistance(996, 'es-ES')).toBe('1 km');
		expect(formatDistance(1234, 'es-ES')).toBe('1,2 km');
		expect(formatDistance(1234, 'gl-ES')).toBe('1,2 km');
		expect(formatDistance(2000, 'es-ES')).toBe('2 km');
		expect(formatDistance(14_321, 'es-ES')).toBe('14 km');
	});
});

describe('directionsUrl', () => {
	const areal = { lat: 42.23953, lon: -8.7186 };

	it('por defecto, ruta en Google Maps', () => {
		expect(directionsUrl(areal)).toBe(
			'https://www.google.com/maps/dir/?api=1&destination=42.23953,-8.7186'
		);
	});

	it('o en Apple Maps, en coche', () => {
		expect(directionsUrl(areal, 'apple')).toBe(
			'https://maps.apple.com/?daddr=42.23953,-8.7186&dirflg=d'
		);
	});
});
