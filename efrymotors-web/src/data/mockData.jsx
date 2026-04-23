import React from 'react';
import {
    Settings,
    Disc,
    Zap,
    Activity,
    CircleDashed,
    Compass,
    MoveVertical,
    RefreshCw,
    Link,
    Gem,
    Box
} from 'lucide-react';

export const BRANDS = [
    { id: 'yamaha', name: 'Yamaha', image: 'https://placehold.co/400x300/003366/ffffff?text=YAMAHA' },
    { id: 'honda', name: 'Honda', image: 'https://placehold.co/400x300/cc0000/ffffff?text=HONDA' },
    { id: 'suzuki', name: 'Suzuki', image: 'https://placehold.co/400x300/004488/ffffff?text=SUZUKI' },
    { id: 'kawasaki', name: 'Kawasaki', image: 'https://placehold.co/400x300/00cc00/000000?text=KAWASAKI' },
    { id: 'ktm', name: 'KTM', image: 'https://placehold.co/400x300/ff6600/ffffff?text=KTM' },
    { id: 'bajaj', name: 'Bajaj', image: 'https://placehold.co/400x300/0055aa/ffffff?text=BAJAJ' },
];

export const SYSTEMS = [
    {
        id: 'direccion',
        name: 'DIRECCION',
        icon: <Compass className="w-6 h-6" />,
        subcategories: [
            { id: 'rodamientos', name: 'Rodamientos de Dirección' },
            { id: 'volantes', name: 'Manubrios y Volantes' },
            { id: 'cunas', name: 'Cunas de Dirección' }
        ]
    },
    {
        id: 'suspension',
        name: 'SUSPENSION',
        icon: <MoveVertical className="w-6 h-6" />,
        subcategories: [
            { id: 'barras', name: 'Barras y Retenes' },
            { id: 'amortiguadores', name: 'Amortiguadores Traseros' }
        ]
    },
    {
        id: 'electrico',
        name: 'ELECTRICO',
        icon: <Zap className="w-6 h-6" />,
        subcategories: [
            { id: 'baterias', name: 'Baterías' },
            { id: 'bujias', name: 'Bujías y Cables' },
            { id: 'luces', name: 'Faros y Direccionales' },
            { id: 'cdi', name: 'CDI y Reguladores' }
        ]
    },
    {
        id: 'freno',
        name: 'FRENO',
        icon: <Disc className="w-6 h-6" />,
        subcategories: [
            { id: 'pastillas', name: 'Pastillas de Freno' },
            { id: 'discos', name: 'Discos de Freno' },
            { id: 'bombas', name: 'Bombas y Calipers' },
            { id: 'liquidos', name: 'Líneas y Líquidos' }
        ]
    },
    {
        id: 'motor',
        name: 'MOTOR',
        icon: <Settings className="w-6 h-6" />,
        subcategories: [
            { id: 'pistones', name: 'Pistones y Anillos' },
            { id: 'valvulas', name: 'Válvulas y Resortes' },
            { id: 'juntas', name: 'Juntas y Empaques' },
            { id: 'carter', name: 'Cárter y Tapas' }
        ]
    },
    {
        id: 'transmision',
        name: 'TRANSMISION',
        icon: <RefreshCw className="w-6 h-6" />,
        subcategories: [
            { id: 'embrague', name: 'Kits de Embrague' },
            { id: 'caja', name: 'Caja de Cambios' },
            { id: 'ejes', name: 'Ejes y Selectores' }
        ]
    },
    {
        id: 'ruedas',
        name: 'RUEDAS',
        icon: <CircleDashed className="w-6 h-6" />,
        subcategories: [
            { id: 'llantas', name: 'Neumáticos' },
            { id: 'radios', name: 'Radios y Aros' },
            { id: 'camaras', name: 'Cámaras' }
        ]
    },
    {
        id: 'traccion',
        name: 'TRACCION',
        icon: <Link className="w-6 h-6" />,
        subcategories: [
            { id: 'cadenas', name: 'Kits de Arrastre' },
            { id: 'piñones', name: 'Piñones y Coronas' }
        ]
    },
    {
        id: 'accesorios',
        name: 'ACCESORIOS',
        icon: <Gem className="w-6 h-6" />,
        subcategories: [
            { id: 'cascos', name: 'Cascos' },
            { id: 'guantes', name: 'Guantes' },
            { id: 'seguridad', name: 'Candados y Alarmas' },
            { id: 'estetica', name: 'Calcomanías y Estética' }
        ]
    },
    {
        id: 'otros',
        name: 'OTROS',
        icon: <Box className="w-6 h-6" />,
        subcategories: [
            { id: 'aceites', name: 'Aceites y Lubricantes' },
            { id: 'herramientas', name: 'Herramientas' },
            { id: 'varios', name: 'Varios' }
        ]
    }
];

export const STORES = [
    { id: 1, name: 'Casa Matriz', address: 'Av. Heroínas #123, Centro', schedule: '08:00 - 18:30', phone: '59170707071' },
    { id: 2, name: 'Sucursal Norte', address: 'Av. América #456, Zona Norte', schedule: '09:00 - 19:00', phone: '59170707072' },
    { id: 3, name: 'Sucursal Sur', address: 'Av. Petrolera Km 4', schedule: '08:00 - 17:00', phone: '59170707073' }
];

export const PRODUCTS = {
    'pistones': [
        { id: 'P-001', brandId: 'yamaha', sku: '4592K11', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Piston+R6', desc: 'Pistón Forjado Alta Compresión', material: 'Aluminio 2618', bore: '67.00mm', comp: '11.5:1', model: 'Yamaha YZF-R6', price: 145.00, discount: 10 },
        { id: 'P-002', brandId: 'honda', sku: '4592K12', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Piston+CG', desc: 'Pistón Estándar OEM', material: 'Aluminio Fundido', bore: '54.00mm', comp: '9.8:1', model: 'Honda CG125', price: 35.50, discount: 0 },
        { id: 'P-003', brandId: 'ktm', sku: '4592K13', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Kit+KTM', desc: 'Kit Pistón + Anillos Cerámicos', material: 'Aleación Si-Al', bore: '78.00mm', comp: '12.0:1', model: 'KTM EXC 300', price: 180.20, discount: 5 },
        { id: 'P-004', brandId: 'suzuki', sku: '4592K14', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Piston+GN', desc: 'Pistón Sobramedida +0.50', material: 'Aluminio Fundido', bore: '57.50mm', comp: '9.5:1', model: 'Suzuki GN125', price: 42.00, discount: 0 },
        { id: 'P-005', brandId: 'yamaha', sku: '4592K15', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Piston+FZ', desc: 'Pistón FZ16 Estándar', material: 'Aluminio', bore: '58.00mm', comp: '9.5:1', model: 'Yamaha FZ16', price: 45.00, discount: 0 },
        { id: 'P-006', brandId: 'universal', sku: '4592K99', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Kit+Clips', desc: 'Kit Clips de Pistón Universal', material: 'Acero Templado', bore: 'Var', comp: 'N/A', model: 'Universal', price: 12.00, discount: 0 },
    ],
    'pastillas': [
        { id: 'B-001', brandId: 'yamaha', sku: '8812T55', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Pastilla+R1', desc: 'Pastillas Sinterizadas Racing', material: 'Sinterizado HH', pos: 'Delantero', temp: '750°C', model: 'Yamaha R1', price: 65.00, discount: 15 },
        { id: 'B-002', brandId: 'honda', sku: '8812T56', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Pastilla+Org', desc: 'Pastillas Orgánicas Ciudad', material: 'Orgánico/Kevlar', pos: 'Trasero', temp: '400°C', model: 'Honda PCX150', price: 18.50, discount: 0 },
        { id: 'B-003', brandId: 'kawasaki', sku: '8812T57', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Pastilla+KLR', desc: 'Pastillas Semi-Metálicas', material: 'Semi-Metal', pos: 'Delantero', temp: '550°C', model: 'Kawasaki KLR650', price: 32.00, discount: 0 },
    ],
    'cadenas': [
        { id: 'C-001', brandId: 'universal', sku: '2291L12', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Cadena+520', desc: 'Cadena O-Ring Dorada', paso: '520', links: '120', tensile: '8500 lbs', model: 'Universal', price: 89.99, discount: 20 },
        { id: 'C-002', brandId: 'honda', sku: '2291L13', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Cadena+428', desc: 'Cadena Reforzada Sin Retenes', paso: '428', links: '132', tensile: '4500 lbs', model: 'Motos Trabajo 150cc', price: 25.00, discount: 0 },
        { id: 'C-003', brandId: 'bmw', sku: '2291L14', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Cadena+525', desc: 'Cadena X-Ring Alta Resistencia', paso: '525', links: '118', tensile: '9200 lbs', model: 'BMW F800GS', price: 110.50, discount: 5 },
    ],
    'valvulas': [
        { id: 'V-001', brandId: 'bajaj', sku: '3310V22', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Valvulas+Pulsar', desc: 'Kit Válvulas Admisión/Escape', material: 'Acero Inoxidable', type: 'Kit', engine: '200NS', model: 'Pulsar 200NS', price: 28.00, discount: 0 },
        { id: 'V-002', brandId: 'universal', sku: '3310V99', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Sellos+Valvula', desc: 'Sellos de Válvula Viton', material: 'Viton', qty: '4 unidades', size: '5.5mm', model: 'Universal', price: 8.50, discount: 0 }
    ]
};

export const BANK_DETAILS = [
    { id: 'bank', label: 'Banco', value: 'Banco Mercantil' },
    { id: 'account', label: 'Cuenta', value: '407-1234567-00' },
    { id: 'owner', label: 'Titular', value: 'Gutierrez Motors S.A.' },
    { id: 'nit', label: 'NIT', value: '1020304050' },
];

export const calculateFinalPrice = (price, discount) => {
    return discount > 0 ? price * (1 - discount / 100) : price;
};
