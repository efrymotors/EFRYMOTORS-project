import 'package:flutter/material.dart';

import '../models/brand.dart';
import '../models/system.dart';
import '../models/product.dart';

const List<Brand> brands = [
  Brand(id: 'yamaha', name: 'Yamaha', image: 'https://placehold.co/400x300/003366/ffffff?text=YAMAHA'),
  Brand(id: 'honda', name: 'Honda', image: 'https://placehold.co/400x300/cc0000/ffffff?text=HONDA'),
  Brand(id: 'suzuki', name: 'Suzuki', image: 'https://placehold.co/400x300/004488/ffffff?text=SUZUKI'),
  Brand(id: 'kawasaki', name: 'Kawasaki', image: 'https://placehold.co/400x300/00cc00/000000?text=KAWASAKI'),
  Brand(id: 'ktm', name: 'KTM', image: 'https://placehold.co/400x300/ff6600/ffffff?text=KTM'),
  Brand(id: 'bajaj', name: 'Bajaj', image: 'https://placehold.co/400x300/0055aa/ffffff?text=BAJAJ'),
];

const List<Map<String, dynamic>> stores = [
  {
    'id': 'matriz',
    'name': 'Casa Matriz',
    'address': 'Av. Heroínas #123, Centro',
    'responsible': 'Juan Pérez',
    'status': 'ACTIVO',
    'lat': -17.3935,
    'lng': -66.1570
  },
  {
    'id': 'norte',
    'name': 'Sucursal Norte',
    'address': 'Av. América #456, Zona Norte',
    'responsible': 'Maria López',
    'status': 'ACTIVO',
    'lat': -17.3700,
    'lng': -66.1600
  },
  {
    'id': 'sur',
    'name': 'Sucursal Sur',
    'address': 'Av. Petrolera Km 4',
    'responsible': 'Carlos Ruiz',
    'status': 'INACTIVO', // Simulating inactive store
    'lat': -17.4200,
    'lng': -66.1400
  }
];


const List<System> systems = [
  System(
    id: 'direccion',
    name: 'DIRECCION',
    iconName: 'direction',
    color: Colors.cyan,
    type: 'moto',
    subcategories: [
      SubCategory(id: 'rodamientos', name: 'Rodamientos de Dirección'),
    ],
  ),
  System(
    id: 'suspension',
    name: 'SUSPENSION',
    iconName: 'suspension',
    color: Colors.orange,
    type: 'moto',
    subcategories: [
      SubCategory(id: 'barras', name: 'Barras y Retenes'),
      SubCategory(id: 'amortiguadores', name: 'Amortiguadores Traseros'),
    ],
  ),
  System(
    id: 'electrico',
    name: 'ELECTRICO',
    iconName: 'electric',
    color: Colors.amber,
    type: 'moto',
    subcategories: [
      SubCategory(id: 'baterias', name: 'Baterías'),
      SubCategory(id: 'bujias', name: 'Bujías y Cables'),
      SubCategory(id: 'luces', name: 'Faros y Direccionales'),
      SubCategory(id: 'cdi', name: 'CDI y Reguladores'),
    ],
  ),
  System(
    id: 'freno',
    name: 'FRENO',
    iconName: 'brake',
    color: Colors.red,
    type: 'moto',
    subcategories: [
      SubCategory(id: 'bomba_freno_delantero', name: 'BOMBA DE FRENO DELANTERO'),
      SubCategory(id: 'manguera_hidraulico', name: 'MANGUERA HIDRAULICO'),
      SubCategory(id: 'mordaza_delantera', name: 'MORDAZA DELANTERA'),
      SubCategory(id: 'pastillas_delanteras', name: 'PASTILLAS DELANTERAS'),
      SubCategory(id: 'palanca_freno_trasero', name: 'PALANCA DE FRENO TRASERO'),
      SubCategory(id: 'barilla_freno', name: 'BARILLA DE FRENO'),
      SubCategory(id: 'brazo_freno', name: 'BRAZO DE FRENO'),
      SubCategory(id: 'balatas', name: 'BALATAS'),
      SubCategory(id: 'porta_balatas', name: 'PORTA BALATAS'),
      SubCategory(id: 'perno_soporte', name: 'PERNO DE SOPORTE'),
    ],
  ),
  System(
    id: 'motor',
    name: 'MOTOR',
    iconName: 'motor',
    color: Colors.blue,
    type: 'moto',
    subcategories: [
      SubCategory(id: 'pistones', name: 'Pistones y Anillos'),
      SubCategory(id: 'valvulas', name: 'Válvulas y Resortes'),
      SubCategory(id: 'juntas', name: 'Juntas y Empaques'),
    ],
  ),
  System(
    id: 'transmision',
    name: 'TRANSMISION',
    iconName: 'transmission',
    color: Colors.purple,
    type: 'moto',
    subcategories: [
      SubCategory(id: 'embrague', name: 'Kits de Embrague'),
    ],
  ),
  System(
    id: 'ruedas',
    name: 'RUEDAS',
    iconName: 'wheels',
    color: Colors.brown,
    type: 'moto',
    subcategories: [
      SubCategory(id: 'llantas', name: 'Neumáticos'),
      SubCategory(id: 'radios', name: 'Radios y Aros'),
    ],
  ),
  System(
    id: 'traccion',
    name: 'TRACCION',
    iconName: 'traction',
    color: Colors.green,
    type: 'moto',
    subcategories: [
      SubCategory(id: 'cadenas', name: 'Cadenas y Piñones'),
    ],
  ),
  System(
    id: 'accesorios_moto',
    name: 'ACCESORIOS',
    iconName: 'accessories',
    color: Colors.pink,
    type: 'moto',
    subcategories: [],
  ),
  // PRODUCTOS
  System(
    id: 'selladores',
    name: 'SELLADORES',
    iconName: 'selladores',
    color: Colors.blueGrey,
    type: 'productos',
    subcategories: [],
  ),
  System(
    id: 'lubricantes',
    name: 'LUBRICANTES',
    iconName: 'lubricantes',
    color: Colors.brown,
    type: 'productos',
    subcategories: [],
  ),
  System(
    id: 'limpieza',
    name: 'LIMPIEZA',
    iconName: 'limpieza',
    color: Colors.teal,
    type: 'productos',
    subcategories: [],
  ),
  System(
    id: 'aditivos',
    name: 'ADITIVOS',
    iconName: 'aditivos',
    color: Colors.deepPurple,
    type: 'productos',
    subcategories: [],
  ),
  System(
    id: 'herramientas',
    name: 'HERRAMIENTAS',
    iconName: 'herramientas',
    color: Colors.grey,
    type: 'productos',
    subcategories: [],
  ),
  System(
    id: 'consumibles',
    name: 'CONSUMIBLES',
    iconName: 'consumibles',
    color: Colors.indigo,
    type: 'productos',
    subcategories: [],
  ),
  // ACCESORIOS
  System(
    id: 'cascos',
    name: 'CASCOS',
    iconName: 'cascos',
    color: Colors.redAccent,
    type: 'accesorios',
    subcategories: [],
  ),
  System(
    id: 'guantes',
    name: 'GUANTES',
    iconName: 'guantes',
    color: Colors.orangeAccent,
    type: 'accesorios',
    subcategories: [],
  ),
  System(
    id: 'proteccion',
    name: 'PROTECCION',
    iconName: 'proteccion',
    color: Colors.blueAccent,
    type: 'accesorios',
    subcategories: [],
  ),
  System(
    id: 'ropa',
    name: 'ROPA',
    iconName: 'ropa',
    color: Colors.pinkAccent,
    type: 'accesorios',
    subcategories: [],
  ),
];

const Map<String, List<Product>> products = {
  'pistones': [
    Product(
      id: 'P-001', 
      brandId: 'yamaha', 
      sku: '4592K11', 
      image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Piston+R6', 
      name: 'Pistón Forjado Alta Compresión',
      desc: 'Pistón Forjado Alta Compresión', 
      specs: {'material': 'Aluminio 2618', 'bore': '67.00mm', 'comp': '11.5:1'}, 
      model: 'Yamaha YZF-R6', 
      price: 145.00, 
      discount: 10,
    ),
    Product(id: 'P-002', brandId: 'honda', sku: '4592K12', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Piston+CG', name: 'Pistón Estándar OEM', desc: 'Pistón Estándar OEM', specs: {'material': 'Aluminio Fundido', 'bore': '54.00mm', 'comp': '9.8:1'}, model: 'Honda CG125', price: 35.50, discount: 0),
    Product(id: 'P-003', brandId: 'ktm', sku: '4592K13', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Kit+KTM', name: 'Kit Pistón + Anillos Cerámicos', desc: 'Kit Pistón + Anillos Cerámicos', specs: {'material': 'Aleación Si-Al', 'bore': '78.00mm', 'comp': '12.0:1'}, model: 'KTM EXC 300', price: 180.20, discount: 5),
    Product(id: 'P-004', brandId: 'suzuki', sku: '4592K14', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Piston+GN', name: 'Pistón Sobramedida +0.50', desc: 'Pistón Sobramedida +0.50', specs: {'material': 'Aluminio Fundido', 'bore': '57.50mm', 'comp': '9.5:1'}, model: 'Suzuki GN125', price: 42.00, discount: 0),
    Product(id: 'P-005', brandId: 'yamaha', sku: '4592K15', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Piston+FZ', name: 'Pistón FZ16 Estándar', desc: 'Pistón FZ16 Estándar', specs: {'material': 'Aluminio', 'bore': '58.00mm', 'comp': '9.5:1'}, model: 'Yamaha FZ16', price: 45.00, discount: 0),
  ],
  'pastillas_delanteras': [
    Product(id: 'B-001', brandId: 'yamaha', sku: '8812T55', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Pastilla+R1', name: 'Pastillas Sinterizadas Racing', desc: 'Pastillas Sinterizadas Racing', specs: {'material': 'Sinterizado HH', 'pos': 'Delantero', 'temp': '750°C'}, model: 'Yamaha R1', price: 65.00, discount: 15),
    Product(id: 'B-002', brandId: 'honda', sku: '8812T56', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Pastilla+Org', name: 'Pastillas Orgánicas Ciudad', desc: 'Pastillas Orgánicas Ciudad', specs: {'material': 'Orgánico/Kevlar', 'pos': 'Trasero', 'temp': '400°C'}, model: 'Honda PCX150', price: 18.50, discount: 0),
    Product(id: 'B-003', brandId: 'kawasaki', sku: '8812T57', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Pastilla+KLR', name: 'Pastillas Semi-Metálicas', desc: 'Pastillas Semi-Metálicas', specs: {'material': 'Semi-Metal', 'pos': 'Delantero', 'temp': '550°C'}, model: 'Kawasaki KLR650', price: 32.00, discount: 0),
  ],
  'bomba_freno_delantero': [
     Product(id: 'BF-001', brandId: 'yamaha', sku: 'BF-YAM-01', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Bomba+Freno', name: 'Bomba Freno Delantero Universal', desc: 'Bomba Freno Delantero Universal', specs: {'material': 'Aluminio', 'diametro': '14mm'}, model: 'Universal', price: 45.00, discount: 0),
     Product(id: 'BF-002', brandId: 'honda', sku: 'BF-HON-02', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Bomba+Radial', name: 'Bomba Freno Radial Racing', desc: 'Bomba Freno Radial Racing', specs: {'material': 'Forjado', 'diametro': '19mm'}, model: 'Deportivas', price: 120.00, discount: 10),
  ],
  'manguera_hidraulico': [
     Product(id: 'MH-001', brandId: 'universal', sku: 'MH-UNI-01', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Manguera+Blindada', name: 'Manguera Freno Blindada 90cm', desc: 'Manguera Freno Blindada 90cm', specs: {'largo': '90cm', 'material': 'Acero Inox'}, model: 'Universal', price: 25.00, discount: 0),
  ],
  'mordaza_delantera': [
     Product(id: 'MD-001', brandId: 'bajaj', sku: 'MD-PUL-01', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Mordaza+Pulsar', name: 'Mordaza Freno Delantero Original', desc: 'Mordaza Freno Delantero Original', specs: {'pistones': '2', 'color': 'Dorado'}, model: 'Pulsar NS200', price: 55.00, discount: 5),
  ],
  'palanca_freno_trasero': [
     Product(id: 'PFT-001', brandId: 'honda', sku: 'PFT-XR-01', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Palanca+XT', name: 'Palanca Freno Trasero', desc: 'Palanca Freno Trasero', specs: {'material': 'Acero', 'color': 'Negro'}, model: 'Honda XR150', price: 15.00, discount: 0),
  ],
  'barilla_freno': [
     Product(id: 'BAR-001', brandId: 'universal', sku: 'BAR-UNI-01', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Varilla+Freno', name: 'Varilla Freno Trasero Ajustable', desc: 'Varilla Freno Trasero Ajustable', specs: {'largo': '45cm', 'material': 'Acero Cincado'}, model: 'Universal', price: 8.00, discount: 0),
  ],
  'brazo_freno': [
     Product(id: 'BRZ-001', brandId: 'suzuki', sku: 'BRZ-GN-01', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Brazo+Freno', name: 'Brazo Accionador Freno', desc: 'Brazo Accionador Freno', specs: {'material': 'Acero', 'pos': 'Trasero'}, model: 'Suzuki GN125', price: 5.00, discount: 0),
  ],
  'balatas': [
     Product(id: 'BL-001', brandId: 'yamaha', sku: 'BL-YBR-01', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Balatas+YBR', name: 'Juego Balatas Traseras', desc: 'Juego Balatas Traseras', specs: {'material': 'Orgánico', 'medida': 'Standard'}, model: 'Yamaha YBR125', price: 12.00, discount: 0),
  ],
  'porta_balatas': [
     Product(id: 'PB-001', brandId: 'honda', sku: 'PB-CG-01', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Porta+Balatas', name: 'Porta Balatas Completo', desc: 'Porta Balatas Completo', specs: {'material': 'Aluminio', 'incluye': 'Levas'}, model: 'Honda CG125', price: 35.00, discount: 0),
  ],
  'perno_soporte': [
     Product(id: 'PS-001', brandId: 'universal', sku: 'PS-UNI-01', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Perno+Calipers', name: 'Kit Pernos Soporte Caliper', desc: 'Kit Pernos Soporte Caliper', specs: {'medida': 'M8x1.25', 'dureza': '8.8'}, model: 'Universal', price: 4.00, discount: 0),
  ],
  'cadenas': [
    Product(id: 'C-001', brandId: 'universal', sku: '2291L12', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Cadena+520', name: 'Cadena O-Ring Dorada', desc: 'Cadena O-Ring Dorada', specs: {'paso': '520', 'links': '120', 'tensile': '8500 lbs'}, model: 'Universal', price: 89.99, discount: 20),
    Product(id: 'C-002', brandId: 'honda', sku: '2291L13', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Cadena+428', name: 'Cadena Reforzada Sin Retenes', desc: 'Cadena Reforzada Sin Retenes', specs: {'paso': '428', 'links': '132', 'tensile': '4500 lbs'}, model: 'Motos Trabajo 150cc', price: 25.00, discount: 0),
    Product(id: 'C-003', brandId: 'bmw', sku: '2291L14', image: 'https://placehold.co/400x300/e6f4f1/005a4e?text=Cadena+525', name: 'Cadena X-Ring Alta Resistencia', desc: 'Cadena X-Ring Alta Resistencia', specs: {'paso': '525', 'links': '118', 'tensile': '9200 lbs'}, model: 'BMW F800GS', price: 110.50, discount: 5),
  ],
};
