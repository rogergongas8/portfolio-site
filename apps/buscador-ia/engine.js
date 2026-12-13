/* Buscador IA (modo navegador): traduce una frase en filtros del catálogo sin servidor ni API key.
   Normaliza el texto, entiende sinónimos, negaciones ("que no sea diésel"), importes ("22k", "350 al mes")
   y necesidades implícitas ("esquiar" = 4x4, "perro" = maletero grande, "entrar en Barcelona" = ECO/CERO).
   Después aplica los filtros a un catálogo de ejemplo y, si nada encaja, relaja los menos importantes. */
(function () {
  'use strict';
  // Catálogo inventado para la demo: no es stock real.
  const CATALOG = 
[{"id": 1, "make": "Toyota", "model": "Yaris 120H Active Tech", "body": "compacto", "fuel": "hibrido", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 286, "price": 18900, "quota": 180, "year": 2023, "km": 24000, "label": "ECO", "city": "Sabadell"}, {"id": 2, "make": "Volkswagen", "model": "Golf 1.5 eTSI DSG Life", "body": "compacto", "fuel": "mild", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 381, "price": 21400, "quota": 205, "year": 2023, "km": 29000, "label": "ECO", "city": "Barcelona"}, {"id": 3, "make": "Seat", "model": "Ibiza 1.0 TSI Style", "body": "compacto", "fuel": "gasolina", "gearbox": "manual", "awd": false, "seats": 5, "trunk": 355, "price": 14200, "quota": 135, "year": 2022, "km": 8000, "label": "C", "city": "Barcelona"}, {"id": 4, "make": "Renault", "model": "Clio E-Tech Full Hybrid Techno", "body": "compacto", "fuel": "hibrido", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 301, "price": 17900, "quota": 170, "year": 2024, "km": 27000, "label": "ECO", "city": "Barcelona"}, {"id": 5, "make": "MG", "model": "MG4 Electric Luxury 64 kWh", "body": "compacto", "fuel": "electrico", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 363, "price": 20900, "quota": 200, "year": 2024, "km": 36000, "label": "CERO", "city": "Badalona"}, {"id": 6, "make": "Peugeot", "model": "e-208 GT 51 kWh", "body": "compacto", "fuel": "electrico", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 311, "price": 22500, "quota": 215, "year": 2024, "km": 6000, "label": "CERO", "city": "Barcelona"}, {"id": 7, "make": "Fiat", "model": "500e La Prima", "body": "compacto", "fuel": "electrico", "gearbox": "automatico", "awd": false, "seats": 4, "trunk": 185, "price": 17500, "quota": 165, "year": 2023, "km": 31000, "label": "CERO", "city": "Terrassa"}, {"id": 8, "make": "Hyundai", "model": "i20 1.0 TGDI 48V Klass", "body": "compacto", "fuel": "mild", "gearbox": "manual", "awd": false, "seats": 5, "trunk": 352, "price": 15900, "quota": 150, "year": 2023, "km": 8000, "label": "ECO", "city": "Badalona"}, {"id": 9, "make": "Dacia", "model": "Sandero Stepway ECO-G", "body": "compacto", "fuel": "glp", "gearbox": "manual", "awd": false, "seats": 5, "trunk": 328, "price": 13400, "quota": 125, "year": 2023, "km": 9000, "label": "ECO", "city": "Terrassa"}, {"id": 10, "make": "Skoda", "model": "Fabia 1.0 TSI DSG Selection", "body": "compacto", "fuel": "gasolina", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 380, "price": 16800, "quota": 160, "year": 2023, "km": 7000, "label": "C", "city": "Barcelona"}, {"id": 11, "make": "BMW", "model": "Serie 1 118d Sport", "body": "compacto", "fuel": "diesel", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 380, "price": 23900, "quota": 225, "year": 2022, "km": 18000, "label": "C", "city": "Barcelona"}, {"id": 12, "make": "Mercedes-Benz", "model": "Clase A 250 e Progressive", "body": "compacto", "fuel": "enchufable", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 310, "price": 31900, "quota": 305, "year": 2023, "km": 40000, "label": "CERO", "city": "Terrassa"}, {"id": 13, "make": "Kia", "model": "Niro 1.6 HEV Drive", "body": "suv", "fuel": "hibrido", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 451, "price": 24500, "quota": 235, "year": 2024, "km": 7000, "label": "ECO", "city": "Badalona"}, {"id": 14, "make": "Hyundai", "model": "Tucson 1.6 TGDI HEV 4x4 Tecno", "body": "suv", "fuel": "hibrido", "gearbox": "automatico", "awd": true, "seats": 5, "trunk": 616, "price": 34800, "quota": 330, "year": 2025, "km": 6000, "label": "ECO", "city": "Sabadell"}, {"id": 15, "make": "Toyota", "model": "RAV4 220H AWD-i Advance", "body": "suv", "fuel": "hibrido", "gearbox": "automatico", "awd": true, "seats": 5, "trunk": 580, "price": 36500, "quota": 345, "year": 2024, "km": 22000, "label": "ECO", "city": "Terrassa"}, {"id": 16, "make": "Peugeot", "model": "3008 Hybrid 136 e-DCS6 Allure", "body": "suv", "fuel": "mild", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 520, "price": 31200, "quota": 295, "year": 2025, "km": 13000, "label": "ECO", "city": "Barcelona"}, {"id": 17, "make": "Volvo", "model": "XC60 T6 Recharge AWD Plus", "body": "suv", "fuel": "enchufable", "gearbox": "automatico", "awd": true, "seats": 5, "trunk": 468, "price": 46900, "quota": 445, "year": 2024, "km": 40000, "label": "CERO", "city": "Mataró"}, {"id": 18, "make": "Audi", "model": "Q3 Sportback 45 TFSIe S line", "body": "suv", "fuel": "enchufable", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 380, "price": 41200, "quota": 390, "year": 2024, "km": 39000, "label": "CERO", "city": "Sabadell"}, {"id": 19, "make": "Mercedes-Benz", "model": "GLA 250 e AMG Line", "body": "suv", "fuel": "enchufable", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 385, "price": 36900, "quota": 350, "year": 2024, "km": 10000, "label": "CERO", "city": "Badalona"}, {"id": 20, "make": "Tesla", "model": "Model Y Gran Autonomía AWD", "body": "suv", "fuel": "electrico", "gearbox": "automatico", "awd": true, "seats": 5, "trunk": 854, "price": 39900, "quota": 380, "year": 2024, "km": 27000, "label": "CERO", "city": "Barcelona"}, {"id": 21, "make": "Skoda", "model": "Enyaq 85x Sportline", "body": "suv", "fuel": "electrico", "gearbox": "automatico", "awd": true, "seats": 5, "trunk": 585, "price": 42900, "quota": 410, "year": 2024, "km": 39000, "label": "CERO", "city": "Barcelona"}, {"id": 22, "make": "Kia", "model": "EV6 77 kWh GT-Line", "body": "suv", "fuel": "electrico", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 490, "price": 38900, "quota": 370, "year": 2023, "km": 40000, "label": "CERO", "city": "Barcelona"}, {"id": 23, "make": "Dacia", "model": "Duster 1.3 TCe 4x4 Journey", "body": "suv", "fuel": "gasolina", "gearbox": "manual", "awd": true, "seats": 5, "trunk": 456, "price": 21900, "quota": 210, "year": 2024, "km": 17000, "label": "C", "city": "Girona"}, {"id": 24, "make": "Seat", "model": "Ateca 1.5 TSI DSG FR", "body": "suv", "fuel": "gasolina", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 510, "price": 25900, "quota": 245, "year": 2023, "km": 38000, "label": "C", "city": "Terrassa"}, {"id": 25, "make": "Volkswagen", "model": "Tiguan 2.0 TDI 4Motion R-Line", "body": "suv", "fuel": "diesel", "gearbox": "automatico", "awd": true, "seats": 5, "trunk": 615, "price": 33900, "quota": 320, "year": 2022, "km": 24000, "label": "C", "city": "Girona"}, {"id": 26, "make": "Nissan", "model": "Qashqai e-Power N-Connecta", "body": "suv", "fuel": "hibrido", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 504, "price": 27900, "quota": 265, "year": 2024, "km": 41000, "label": "ECO", "city": "Girona"}, {"id": 27, "make": "Kia", "model": "Sorento 1.6 T-GDi HEV 4x4 7 plazas", "body": "suv", "fuel": "hibrido", "gearbox": "automatico", "awd": true, "seats": 7, "trunk": 604, "price": 44900, "quota": 425, "year": 2024, "km": 27000, "label": "ECO", "city": "Mataró"}, {"id": 28, "make": "Hyundai", "model": "Santa Fe 1.6 TGDI HEV 4x4 7 plazas", "body": "suv", "fuel": "hibrido", "gearbox": "automatico", "awd": true, "seats": 7, "trunk": 628, "price": 45900, "quota": 435, "year": 2024, "km": 19000, "label": "ECO", "city": "Sabadell"}, {"id": 29, "make": "Peugeot", "model": "5008 Hybrid 136 GT 7 plazas", "body": "suv", "fuel": "mild", "gearbox": "automatico", "awd": false, "seats": 7, "trunk": 748, "price": 35900, "quota": 340, "year": 2024, "km": 19000, "label": "ECO", "city": "Barcelona"}, {"id": 30, "make": "Dacia", "model": "Jogger Hybrid 140 Extreme 7 plazas", "body": "monovolumen", "fuel": "hibrido", "gearbox": "automatico", "awd": false, "seats": 7, "trunk": 708, "price": 22900, "quota": 220, "year": 2024, "km": 40000, "label": "ECO", "city": "Mataró"}, {"id": 31, "make": "Citroën", "model": "ë-Berlingo M 50 kWh", "body": "monovolumen", "fuel": "electrico", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 775, "price": 26900, "quota": 255, "year": 2023, "km": 37000, "label": "CERO", "city": "Girona"}, {"id": 32, "make": "Volkswagen", "model": "Touran 1.5 TSI DSG Advance", "body": "monovolumen", "fuel": "gasolina", "gearbox": "automatico", "awd": false, "seats": 7, "trunk": 834, "price": 27900, "quota": 265, "year": 2022, "km": 25000, "label": "C", "city": "Girona"}, {"id": 33, "make": "Skoda", "model": "Octavia Combi 1.5 TSI e-TEC DSG", "body": "familiar", "fuel": "mild", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 640, "price": 26500, "quota": 250, "year": 2024, "km": 22000, "label": "ECO", "city": "Barcelona"}, {"id": 34, "make": "Toyota", "model": "Corolla Touring Sports 140H", "body": "familiar", "fuel": "hibrido", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 596, "price": 25900, "quota": 245, "year": 2024, "km": 11000, "label": "ECO", "city": "Terrassa"}, {"id": 35, "make": "Volvo", "model": "V60 B4 Core", "body": "familiar", "fuel": "mild", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 529, "price": 34900, "quota": 330, "year": 2023, "km": 14000, "label": "ECO", "city": "Sant Boi"}, {"id": 36, "make": "BMW", "model": "Serie 3 Touring 320e", "body": "familiar", "fuel": "enchufable", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 410, "price": 39900, "quota": 380, "year": 2023, "km": 13000, "label": "CERO", "city": "Girona"}, {"id": 37, "make": "Audi", "model": "A4 Avant 35 TDI S tronic", "body": "familiar", "fuel": "diesel", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 495, "price": 28900, "quota": 275, "year": 2022, "km": 30000, "label": "C", "city": "Barcelona"}, {"id": 38, "make": "Mercedes-Benz", "model": "Clase C Estate 300 e", "body": "familiar", "fuel": "enchufable", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 360, "price": 47900, "quota": 455, "year": 2024, "km": 8000, "label": "CERO", "city": "Sant Boi"}, {"id": 39, "make": "Mazda", "model": "MX-5 RF 2.0 Skyactiv-G Zenith", "body": "deportivo", "fuel": "gasolina", "gearbox": "manual", "awd": false, "seats": 2, "trunk": 127, "price": 32900, "quota": 315, "year": 2023, "km": 25000, "label": "C", "city": "Sant Boi"}, {"id": 40, "make": "BMW", "model": "Z4 sDrive20i M Sport", "body": "deportivo", "fuel": "gasolina", "gearbox": "automatico", "awd": false, "seats": 2, "trunk": 281, "price": 44900, "quota": 425, "year": 2022, "km": 35000, "label": "C", "city": "Girona"}, {"id": 41, "make": "Porsche", "model": "718 Boxster 2.0", "body": "deportivo", "fuel": "gasolina", "gearbox": "automatico", "awd": false, "seats": 2, "trunk": 270, "price": 69900, "quota": 665, "year": 2021, "km": 8000, "label": "C", "city": "Barcelona"}, {"id": 42, "make": "Ford", "model": "Mustang Mach-E AWD Gran Autonomía", "body": "suv", "fuel": "electrico", "gearbox": "automatico", "awd": true, "seats": 5, "trunk": 402, "price": 41900, "quota": 400, "year": 2023, "km": 21000, "label": "CERO", "city": "Girona"}, {"id": 43, "make": "Cupra", "model": "Formentor 1.5 e-Hybrid VZ", "body": "suv", "fuel": "enchufable", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 345, "price": 37900, "quota": 360, "year": 2024, "km": 8000, "label": "CERO", "city": "Barcelona"}, {"id": 44, "make": "Cupra", "model": "Born 58 kWh", "body": "compacto", "fuel": "electrico", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 385, "price": 27900, "quota": 265, "year": 2023, "km": 23000, "label": "CERO", "city": "Girona"}, {"id": 45, "make": "Toyota", "model": "C-HR 140H Advance", "body": "suv", "fuel": "hibrido", "gearbox": "automatico", "awd": false, "seats": 5, "trunk": 364, "price": 28900, "quota": 275, "year": 2024, "km": 22000, "label": "ECO", "city": "Terrassa"}, {"id": 46, "make": "Suzuki", "model": "Vitara 1.4 Mild Hybrid 4WD", "body": "suv", "fuel": "mild", "gearbox": "manual", "awd": true, "seats": 5, "trunk": 375, "price": 21500, "quota": 205, "year": 2023, "km": 26000, "label": "ECO", "city": "Barcelona"}, {"id": 47, "make": "Subaru", "model": "Forester 2.0 e-Boxer Sport Plus", "body": "suv", "fuel": "hibrido", "gearbox": "automatico", "awd": true, "seats": 5, "trunk": 509, "price": 33900, "quota": 320, "year": 2023, "km": 33000, "label": "ECO", "city": "Sant Boi"}, {"id": 48, "make": "Land Rover", "model": "Defender 110 P400e", "body": "suv", "fuel": "enchufable", "gearbox": "automatico", "awd": true, "seats": 5, "trunk": 857, "price": 79900, "quota": 760, "year": 2023, "km": 14000, "label": "CERO", "city": "Barcelona"}]
;

  const BODY = { suv: 'SUV / Todocamino', compacto: 'Compacto / Urbano', familiar: 'Familiar', monovolumen: 'Monovolumen', deportivo: 'Deportivo / Cabrio' };
  const FUEL = { electrico: 'Eléctrico', enchufable: 'Híbrido enchufable', hibrido: 'Híbrido', mild: 'Microhíbrido', gasolina: 'Gasolina', diesel: 'Diésel', glp: 'GLP' };
  const MAKES = [...new Set(CATALOG.map(c => c.make))];

  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
  const NUM_WORDS = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, quince: 15, veinte: 20, treinta: 30, cuarenta: 40, cincuenta: 50 };
  const NEG = '(?:no|sin|nada de|que no sea|ni|evitar|odio|excepto|menos)';

  // Palabra clave -> valor. El orden importa: lo más específico primero.
  const BODY_WORDS = [
    [/\b(suv|todo ?camino|crossover|4x4 grande)\b/, 'suv'],
    [/\b(familiar|ranchera|break|touring|combi|station wagon)\b/, 'familiar'],
    [/\b(monovolumen|furgoneta|minivan|furgo)\b/, 'monovolumen'],
    [/\b(deportivo|cabrio|descapotable|roadster|coupe)\b/, 'deportivo'],
    [/\b(compacto|utilitario|urbano|pequeno|para (la )?ciudad|primer coche|aparcar facil)\b/, 'compacto'],
  ];
  const FUEL_WORDS = [
    [/\b(enchufable|phev|plug ?in)\b/, ['enchufable']],
    [/\b(electrico|ev|bateria|100 ?% electrico|cero emisiones)\b/, ['electrico']],
    [/\b(hibrido|hybrid|hev)\b/, ['hibrido', 'mild', 'enchufable']],
    [/\b(microhibrido|mild hybrid|mhev)\b/, ['mild']],
    [/\b(gasolina|tsi|tfsi)\b/, ['gasolina']],
    [/\b(diesel|gasoil|gasoleo|tdi)\b/, ['diesel']],
    [/\b(glp|autogas|gas)\b/, ['glp']],
  ];
  const UNSUPPORTED = [
    [/\b(rojo|azul|negro|blanco|gris|verde|amarillo|naranja|plata)\b/, m => `color ${m}`],
    [/\btecho (solar|panoramico)\b/, () => 'techo solar'],
    [/\b(asientos de piel|cuero|piel)\b/, () => 'tapicería de piel'],
    [/\b(carplay|android auto)\b/, () => 'CarPlay / Android Auto'],
    [/\b(gancho|bola de remolque|remolque)\b/, () => 'enganche de remolque'],
  ];

  function amount(raw) {
    raw = raw.replace(/\s/g, '');
    let m = raw.match(/^(\d+(?:[.,]\d+)?)(k|mil)$/);
    if (m) return Math.round(parseFloat(m[1].replace(',', '.')) * 1000);
    m = raw.match(/^(\d{1,3}(?:[.]\d{3})+|\d+)$/);
    return m ? Number(m[1].replace(/\./g, '')) : null;
  }

  function parse(text) {
    let t = ' ' + norm(text) + ' ';
    Object.entries(NUM_WORDS).forEach(([w, n]) => { t = t.replace(new RegExp(`\\b${w} mil\\b`, 'g'), `${n}000`).replace(new RegExp(`\\b${w} (ninos|hijos|plazas|crios|peques)\\b`, 'g'), `${n} $1`); });
    const q = { body: [], fuel: [], automatic: null, awd: null, eco_label: null, min_seats: null, min_trunk: null, max_price: null, max_quota: null, makes: [], unsupported: [], notes: [] };
    const negated = re => new RegExp(`\\b${NEG} (?:(?:un|una|el|la|los|las|coche|motor) )?${re.source.replace(/^\\b/, '')}`).test(t);

    // Carrocería, con negación ("que no sea un SUV")
    const bodyNo = [];
    BODY_WORDS.forEach(([re, v]) => { if (re.test(t)) (negated(re) ? bodyNo : q.body).push(v); });
    if (!q.body.length && bodyNo.length) q.body = Object.keys(BODY).filter(b => !bodyNo.includes(b));

    // Combustible
    const fuelNo = [];
    FUEL_WORDS.forEach(([re, vals]) => { if (re.test(t)) (negated(re) ? fuelNo : q.fuel).push(...vals); });
    q.fuel = [...new Set(q.fuel)];
    if (fuelNo.length) q.fuel = (q.fuel.length ? q.fuel : Object.keys(FUEL)).filter(f => !fuelNo.includes(f));

    // Cambio y tracción
    if (/\b(automatico|automatic|sin embrague|dsg|cambio auto)\b/.test(t)) q.automatic = true;
    else if (/\b(manual|con marchas|cambio de marchas)\b/.test(t)) q.automatic = false;
    if (/\b(4x4|awd|4wd|traccion (total|integral|a las cuatro)|4 ?motion|quattro|xdrive)\b/.test(t)) q.awd = true;
    else if (/\b(esquiar|esqui|nieve|pirineo|andorra|montana|caminos|campo|rural|barro)\b/.test(t)) { q.awd = true; q.notes.push('4x4 por la nieve o el campo'); }

    // Etiqueta ambiental
    if (/\b(etiqueta (eco|cero|verde)|distintivo|zbe|zona de bajas emisiones|centro de (barcelona|madrid)|entrar en (barcelona|madrid|el centro)|barcelona|madrid)\b/.test(t) && !negated(/\b(eco|cero)\b/)) q.eco_label = true;

    // Plazas y maletero
    let m = t.match(/\b(\d) (plazas|asientos)\b/);
    if (m) q.min_seats = Number(m[1]);
    else if ((m = t.match(/\b(\d) (ninos|hijos|crios|peques)\b/))) { q.min_seats = Number(m[1]) + 2 > 5 ? 7 : 5; q.notes.push(`${m[1]} niños`); }
    else if (/\b(familia numerosa|7 plazas|siete plazas|tercera fila)\b/.test(t)) q.min_seats = 7;
    else if (/\b(familia|ninos|hijos|crios|bebe|peques)\b/.test(t)) { q.min_seats = 5; if (!q.body.length) q.body = ['suv', 'familiar', 'monovolumen']; }
    if ((m = t.match(/\b(\d{3}) ?(l|litros)\b/))) q.min_trunk = Number(m[1]);
    else if (/\b(perro|perros|carrito|maletero grande|mucho maletero|mudanza|bici|bicis|tabla de surf|equipaje)\b/.test(t)) { q.min_trunk = 450; q.notes.push('maletero amplio'); }

    // Importes: cuota mensual primero, luego precio
    const quotaRe = /(?:menos de |hasta |maximo |max |por debajo de |no mas de |unos |sobre )?(\d[\d.,]*\s?(?:k|mil)?)\s?(?:€|eur|euros)?\s?(?:al mes|\/mes|mensuales|de cuota|cuota|a la mensualidad|mes)\b/;
    if ((m = t.match(quotaRe))) { q.max_quota = amount(m[1]); t = t.replace(m[0], ' '); }
    m = t.match(/(?:menos de|hasta|maximo|max|por debajo de|no mas de|presupuesto de|tope de|unos|sobre)\s?(\d[\d.,]*\s?(?:k|mil)?)\s?(?:€|eur|euros)?/) || t.match(/\b(\d{1,3}(?:\.\d{3})+|\d{4,6}|\d+\s?(?:k|mil))\s?(?:€|eur|euros)?\b/);
    if (m) { const v = amount(m[1]); if (v && v >= 3000) q.max_price = v; }
    if (!q.max_price && !q.max_quota && /\b(barato|economico|low cost|poco dinero|ajustado)\b/.test(t)) { q.max_price = 20000; q.notes.push('barato = hasta 20.000 €'); }

    // Marcas del catálogo
    MAKES.forEach(mk => { if (new RegExp(`\\b${norm(mk).replace(/[-\s]+/g, '[-\\s]?')}\\b`).test(t)) q.makes.push(mk); });
    UNSUPPORTED.forEach(([re, f]) => { const x = t.match(re); if (x) q.unsupported.push(f(x[1] || x[0])); });
    return q;
  }

  function toFilters(q) {
    const f = [];
    if (q.makes.length) f.push({ key: 'make', label: 'Marca', value: q.makes.join(' o '), test: c => q.makes.includes(c.make) });
    if (q.body.length) f.push({ key: 'body', label: 'Carrocería', value: q.body.map(b => BODY[b]).join(' o '), test: c => q.body.includes(c.body) });
    if (q.fuel.length) f.push({ key: 'fuel', label: 'Combustible', value: q.fuel.map(x => FUEL[x]).join(', '), test: c => q.fuel.includes(c.fuel) });
    if (q.eco_label) f.push({ key: 'eco', label: 'Distintivo', value: 'ECO / CERO', test: c => c.label !== 'C' });
    if (q.awd) f.push({ key: 'awd', label: 'Tracción', value: '4x4', test: c => c.awd });
    if (q.automatic !== null) f.push({ key: 'gear', label: 'Cambio', value: q.automatic ? 'Automático' : 'Manual', test: c => (c.gearbox === 'automatico') === q.automatic });
    if (q.min_seats) f.push({ key: 'seats', label: 'Plazas', value: `${q.min_seats} o más`, test: c => c.seats >= q.min_seats });
    if (q.min_trunk) f.push({ key: 'trunk', label: 'Maletero', value: `≥ ${q.min_trunk} L`, test: c => c.trunk >= q.min_trunk });
    if (q.max_quota) f.push({ key: 'quota', label: 'Cuota máxima', value: `${q.max_quota.toLocaleString('es-ES')} €/mes`, test: c => c.quota <= q.max_quota });
    if (q.max_price) f.push({ key: 'price', label: 'Precio máximo', value: `${q.max_price.toLocaleString('es-ES')} €`, test: c => c.price <= q.max_price });
    return f;
  }

  const RELAX_ORDER = ['trunk', 'gear', 'make', 'seats', 'body', 'eco', 'fuel', 'awd', 'quota', 'price'];
  function apply(filters) {
    const active = filters.slice(), relaxed = [];
    const run = () => CATALOG.filter(c => active.every(f => f.test(c)));
    let rows = run();
    for (const key of RELAX_ORDER) {
      if (rows.length) break;
      const i = active.findIndex(f => f.key === key);
      if (i === -1) continue;
      relaxed.push(active.splice(i, 1)[0]);
      rows = run();
    }
    return { rows: rows.sort((a, b) => a.price - b.price), active, relaxed };
  }

  const pub = f => ({ label: f.label, value: f.value });
  function search(text) {
    const t0 = performance.now();
    const q = parse(String(text || '').slice(0, 280));
    const { rows, active, relaxed } = apply(toFilters(q));
    const ms = Math.max(1, Math.round(performance.now() - t0));
    const summary = active.length
      ? `He entendido ${active.length} ${active.length === 1 ? 'filtro' : 'filtros'}${q.notes.length ? ' (' + q.notes.join(', ') + ')' : ''} y lo he resuelto en ${ms} ms en tu navegador.`
      : 'No he encontrado filtros claros en tu frase. Te enseño lo más asequible del catálogo.';
    return { summary, filters: active.map(pub), relaxed: relaxed.map(pub), unsupported: q.unsupported, count: rows.length, url: '#', matches: rows.slice(0, 3), engine: 'navegador' };
  }

  window.BuscadorEngine = { search, parse, catalog: CATALOG };
})();
