import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
    Search,
    Menu,
    ShoppingCart,
    ChevronRight,
    ChevronDown,
    X,
    Wrench,
    Zap,
    Disc,
    Activity,
    CircleDashed,
    Settings,
    Filter,
    Info,
    Tag,
    Bike,
    ArrowLeft,
    Trash2,
    CheckCircle,
    Plus,
    Minus,
    QrCode,
    Landmark,
    Upload,
    FileText,
    CreditCard,
    Copy,
    Check,
    Download,
    Truck,
    MapPin,
    Store,
    Clock,
    MessageCircle,
    UserCheck,
    AlertTriangle,
    Printer,
    Share2,
    Calendar,
    ShoppingBag,
    PackageSearch,
    ClipboardList,
    AlertCircle,
    User,
    LogOut,
    Mail,
    Lock,
    UserPlus,
    Smartphone,
    MessageSquare,
    Eye,
    EyeOff,
    ShieldCheck,
    Send
} from 'lucide-react';

// --- DATOS SIMULADOS (MOCK DATA) ---

const BRANDS = [
    { id: 'yamaha', name: 'Yamaha', image: 'https://placehold.co/400x300/003366/ffffff?text=YAMAHA' },
    { id: 'honda', name: 'Honda', image: 'https://placehold.co/400x300/cc0000/ffffff?text=HONDA' },
    { id: 'suzuki', name: 'Suzuki', image: 'https://placehold.co/400x300/004488/ffffff?text=SUZUKI' },
    { id: 'kawasaki', name: 'Kawasaki', image: 'https://placehold.co/400x300/00cc00/000000?text=KAWASAKI' },
    { id: 'ktm', name: 'KTM', image: 'https://placehold.co/400x300/ff6600/ffffff?text=KTM' },
    { id: 'bajaj', name: 'Bajaj', image: 'https://placehold.co/400x300/0055aa/ffffff?text=BAJAJ' },
];

const SYSTEMS = [
    {
        id: 'motor',
        name: 'Motor y Transmisión',
        icon: <Settings className="w-6 h-6" />,
        subcategories: [
            { id: 'pistones', name: 'Pistones y Anillos' },
            { id: 'valvulas', name: 'Válvulas y Resortes' },
            { id: 'embrague', name: 'Kits de Embrague' },
            { id: 'juntas', name: 'Juntas y Empaques' }
        ]
    },
    {
        id: 'frenos',
        name: 'Sistema de Frenos',
        icon: <Disc className="w-6 h-6" />,
        subcategories: [
            { id: 'pastillas', name: 'Pastillas de Freno' },
            { id: 'discos', name: 'Discos de Freno' },
            { id: 'bombas', name: 'Bombas y Calipers' },
            { id: 'liquidos', name: 'Líneas y Líquidos' }
        ]
    },
    {
        id: 'electrico',
        name: 'Sistema Eléctrico',
        icon: <Zap className="w-6 h-6" />,
        subcategories: [
            { id: 'baterias', name: 'Baterías' },
            { id: 'bujias', name: 'Bujías y Cables' },
            { id: 'luces', name: 'Faros y Direccionales' },
            { id: 'cdi', name: 'CDI y Reguladores' }
        ]
    },
    {
        id: 'suspension',
        name: 'Suspensión y Dirección',
        icon: <Activity className="w-6 h-6" />,
        subcategories: [
            { id: 'barras', name: 'Barras y Retenes' },
            { id: 'amortiguadores', name: 'Amortiguadores Traseros' },
            { id: 'rodamientos', name: 'Rodamientos de Dirección' }
        ]
    },
    {
        id: 'ruedas',
        name: 'Ruedas y Tracción',
        icon: <CircleDashed className="w-6 h-6" />,
        subcategories: [
            { id: 'cadenas', name: 'Cadenas y Piñones' },
            { id: 'llantas', name: 'Neumáticos' },
            { id: 'radios', name: 'Radios y Aros' }
        ]
    }
];

const STORES = [
    { id: 1, name: 'Casa Matriz', address: 'Av. Heroínas #123, Centro', schedule: '08:00 - 18:30', phone: '59170707071' },
    { id: 2, name: 'Sucursal Norte', address: 'Av. América #456, Zona Norte', schedule: '09:00 - 19:00', phone: '59170707072' },
    { id: 3, name: 'Sucursal Sur', address: 'Av. Petrolera Km 4', schedule: '08:00 - 17:00', phone: '59170707073' }
];

const PRODUCTS = {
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

// --- COMPONENTES AUXILIARES ---

// Calculadora de precios
const calculateFinalPrice = (price, discount) => {
    return discount > 0 ? price * (1 - discount / 100) : price;
};

// --- COMPONENTES VISUALES ---

const Header = ({ cartCount, onOpenCart, onOpenTracking, user, onOpenAuth, onLogout }) => (
    <header className="bg-[#005a4e] text-white shadow-md sticky top-0 z-50">
        <div className="max-w-[1600px] mx-auto px-4 py-3">
            <div className="flex items-center justify-between gap-4">
                {/* Logo Area */}
                <div className="flex items-center gap-2 min-w-fit select-none">
                    <div className="bg-yellow-400 p-1 rounded-sm text-black font-bold border-2 border-white">
                        <Wrench size={20} />
                    </div>
                    <div className="leading-tight hidden sm:block">
                        <h1 className="font-bold text-lg tracking-tight">GUTIERREZ-MOTORS</h1>
                        <p className="text-[10px] text-yellow-300 tracking-wider uppercase">Repuestos por Marca</p>
                    </div>
                </div>

                {/* Links & Cart */}
                <div className="flex items-center gap-4 text-sm font-medium">
                    {/* Botón de Seguimiento */}
                    <button
                        onClick={onOpenTracking}
                        className="flex items-center gap-1 cursor-pointer hover:text-yellow-300 transition-colors bg-white/10 px-3 py-1.5 rounded-full"
                    >
                        <PackageSearch size={18} />
                        <span className="hidden sm:inline">Rastrear pedido</span>
                    </button>

                    {/* Botón Carrito */}
                    <button
                        onClick={onOpenCart}
                        className="flex items-center gap-2 cursor-pointer hover:text-yellow-300 transition-colors border border-white/30 px-3 py-1.5 rounded-full"
                    >
                        <div className="relative">
                            <ShoppingCart size={18} />
                            {cartCount > 0 && (
                                <span className="absolute -top-2 -right-2 bg-yellow-400 text-black text-[10px] font-bold rounded-full h-4 w-4 flex items-center justify-center border border-[#005a4e]">
                                    {cartCount}
                                </span>
                            )}
                        </div>
                        <span className="hidden sm:inline">Mi Carrito</span>
                    </button>

                    {/* Botón de Autenticación (AHORA AL FINAL) */}
                    {user ? (
                        <div className="flex items-center gap-2 border-l border-white/20 pl-4 ml-2">
                            <span className="hidden md:block text-xs text-right leading-tight">
                                <span className="block text-yellow-300">Hola,</span>
                                <span className="font-bold">{user.name}</span>
                            </span>
                            <button
                                onClick={onLogout}
                                className="p-2 hover:bg-white/10 rounded-full transition-colors text-red-300 hover:text-red-200"
                                title="Cerrar Sesión"
                            >
                                <LogOut size={20} />
                            </button>
                        </div>
                    ) : (
                        <button
                            onClick={onOpenAuth}
                            className="flex items-center gap-1 cursor-pointer hover:text-yellow-300 transition-colors border border-white/30 px-3 py-1.5 rounded-full ml-2"
                        >
                            <User size={18} />
                            <span className="hidden sm:inline">Ingresar</span>
                        </button>
                    )}
                </div>
            </div>
        </div>
    </header>
);

// --- COMPONENTE DE AUTENTICACIÓN (FLOW MANUAL WHATSAPP SEGURO) ---
const AuthModal = ({ isOpen, onClose, onLogin }) => {
    const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
    const [step, setStep] = useState('form'); // 'form' | 'verification' (Solo para registro)

    const [isLoading, setIsLoading] = useState(false);

    // Form States
    const [phoneNumber, setPhoneNumber] = useState('');
    const [password, setPassword] = useState('');
    const [userName, setUserName] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    // Estado para el Token generado localmente
    const [activationToken, setActivationToken] = useState('');

    // El número de la empresa que recibirá el mensaje
    const BUSINESS_PHONE = '59170707070'; // Reemplazar con el número real que tiene MacroDroid

    // Resetear al abrir
    useEffect(() => {
        if (isOpen) {
            setAuthMode('login');
            setStep('form');
            setIsLoading(false);
            setPhoneNumber('');
            setPassword('');
            setUserName('');
            setShowPassword(false);
            setActivationToken('');
        }
    }, [isOpen]);

    // Cambiar entre Login y Registro
    const switchMode = (mode) => {
        setAuthMode(mode);
        setStep('form');
        setPassword('');
        // No reseteamos phoneNumber para mejor UX
    };

    // --- MANEJADORES LOGIN ---
    const handleLoginSubmit = (e) => {
        e.preventDefault();
        if (phoneNumber.length < 8) {
            alert('Ingresa un número válido (8 dígitos)');
            return;
        }
        if (password.length < 4) {
            alert('La contraseña es muy corta');
            return;
        }

        setIsLoading(true);
        // SIMULACIÓN LOGIN
        setTimeout(() => {
            setIsLoading(false);
            // Login Exitoso con correo fake generado internamente
            const user = {
                id: 'USER-' + phoneNumber,
                name: 'Usuario Verificado', // En real vendría de BD
                email: `${phoneNumber}@gutierrez-fake.com`,
                phone: '+591' + phoneNumber
            };
            onLogin(user);
            onClose();
        }, 1500);
    };

    // --- MANEJADORES REGISTRO (Paso 1: Llenar Datos y Generar Token) ---
    const handleSignupFormSubmit = (e) => {
        e.preventDefault();
        if (phoneNumber.length < 8) {
            alert('Ingresa un número válido de celular');
            return;
        }
        if (!userName.trim()) {
            alert('Ingresa tu nombre completo');
            return;
        }
        if (password.length < 4) {
            alert('Crea una contraseña más segura');
            return;
        }

        // 1. GENERAR TOKEN ÚNICO
        const token = `SEC-${Math.floor(100000 + Math.random() * 900000)}`;
        setActivationToken(token);

        // 2. Pasamos a la pantalla de verificación manual
        setStep('verification');
    };

    // --- MANEJADORES REGISTRO (Paso 2: Acción WhatsApp con Token) ---
    const handleOpenWhatsApp = () => {
        // Mensaje con el formato exacto para que MacroDroid haga el match
        const message = `Solicito activar mi cuenta en Gutierrez-Motors.\n\nToken de Seguridad: ${activationToken}\n\n(No modifique este mensaje)`;
        const url = `https://wa.me/${BUSINESS_PHONE}?text=${encodeURIComponent(message)}`;

        // Abrir WhatsApp
        window.open(url, '_blank');
    };

    const handleVerificationDone = () => {
        setIsLoading(true);
        // Simulación: El usuario confirmó que envió el mensaje.
        // En un caso real, el backend/MacroDroid recibiría el mensaje y activaría la cuenta.
        // Aquí redirigimos al usuario al login para que espere su activación.
        setTimeout(() => {
            setIsLoading(false);
            alert("Solicitud enviada. Tu cuenta se activará automáticamente si el número coincide.");
            switchMode('login'); // Mandar al usuario al login para que entre
        }, 1500);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose}></div>

            <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
                {/* Header Modal */}
                <div className="bg-[#005a4e] p-6 text-center text-white relative">
                    <button onClick={onClose} className="absolute top-4 right-4 hover:bg-white/20 p-1 rounded-full"><X size={20} /></button>
                    <div className="mx-auto bg-white/10 w-16 h-16 rounded-full flex items-center justify-center mb-3">
                        {authMode === 'login' ? <User size={32} /> : <UserPlus size={32} />}
                    </div>
                    <h2 className="text-xl font-bold">
                        {authMode === 'login' && 'Iniciar Sesión'}
                        {authMode === 'signup' && step === 'form' && 'Crear Cuenta'}
                        {authMode === 'signup' && step === 'verification' && 'Verificación de Seguridad'}
                    </h2>
                    <p className="text-xs text-white/70 mt-1">
                        {authMode === 'login' && 'Accede con tu celular y contraseña'}
                        {authMode === 'signup' && step === 'form' && 'Llena tus datos para comenzar'}
                        {authMode === 'signup' && step === 'verification' && 'Validación de número única'}
                    </p>
                </div>

                <div className="p-6">

                    {/* --- VISTA: LOGIN (Celular + Pass) --- */}
                    {authMode === 'login' && (
                        <form onSubmit={handleLoginSubmit} className="space-y-4">
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-600 ml-1">Celular</label>
                                <div className="relative flex items-center">
                                    <div className="absolute left-0 top-0 bottom-0 bg-gray-100 border border-r-0 border-gray-300 rounded-l-lg px-3 flex items-center gap-1 text-gray-600 font-mono text-sm">
                                        <img src="https://flagcdn.com/w20/bo.png" alt="BO" className="w-5" />
                                        +591
                                    </div>
                                    <input
                                        type="tel"
                                        required
                                        maxLength={8}
                                        value={phoneNumber}
                                        onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                                        placeholder="Ej. 70712345"
                                        className="w-full pl-24 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#005a4e] outline-none text-lg font-bold tracking-widest text-gray-800"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-600 ml-1">Contraseña</label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-3 text-gray-400" size={18} />
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="Tu contraseña"
                                        className="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#005a4e] outline-none"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                                    >
                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full bg-[#005a4e] text-white py-3 rounded-lg font-bold hover:bg-[#004239] transition-colors flex items-center justify-center gap-2 shadow-lg disabled:opacity-70"
                            >
                                {isLoading ? <span className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></span> : 'Ingresar'}
                            </button>

                            <p className="text-center text-sm text-gray-600 mt-4">
                                ¿No tienes cuenta? <button type="button" onClick={() => switchMode('signup')} className="text-[#005a4e] font-bold hover:underline">Regístrate</button>
                            </p>
                        </form>
                    )}

                    {/* --- VISTA: REGISTRO (2 PASOS) --- */}
                    {authMode === 'signup' && (
                        <>
                            {/* Paso 1: Datos Completos */}
                            {step === 'form' && (
                                <form onSubmit={handleSignupFormSubmit} className="space-y-4">
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-gray-600 ml-1">Nombre Completo</label>
                                        <div className="relative">
                                            <User className="absolute left-3 top-3 text-gray-400" size={18} />
                                            <input
                                                type="text"
                                                required
                                                placeholder="Ej. Juan Pérez"
                                                value={userName}
                                                onChange={(e) => setUserName(e.target.value)}
                                                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#005a4e] outline-none"
                                                autoFocus
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-gray-600 ml-1">Celular</label>
                                        <div className="relative flex items-center">
                                            <div className="absolute left-0 top-0 bottom-0 bg-gray-100 border border-r-0 border-gray-300 rounded-l-lg px-3 flex items-center gap-1 text-gray-600 font-mono text-sm">
                                                <img src="https://flagcdn.com/w20/bo.png" alt="BO" className="w-5" />
                                                +591
                                            </div>
                                            <input
                                                type="tel"
                                                required
                                                maxLength={8}
                                                value={phoneNumber}
                                                onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                                                placeholder="Ej. 70712345"
                                                className="w-full pl-24 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#005a4e] outline-none text-lg font-bold tracking-widest text-gray-800"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-gray-600 ml-1">Crea tu Contraseña</label>
                                        <div className="relative">
                                            <Lock className="absolute left-3 top-3 text-gray-400" size={18} />
                                            <input
                                                type={showPassword ? "text" : "password"}
                                                required
                                                placeholder="Mínimo 4 caracteres"
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                                className="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#005a4e] outline-none"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword(!showPassword)}
                                                className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                                            >
                                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                            </button>
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={isLoading || phoneNumber.length < 8 || !userName || !password}
                                        className="w-full bg-[#005a4e] text-white py-3 rounded-lg font-bold hover:bg-[#004239] transition-colors flex items-center justify-center gap-2 shadow-lg disabled:opacity-70 disabled:cursor-not-allowed"
                                    >
                                        Continuar <ArrowLeft className="rotate-180" size={18} />
                                    </button>

                                    <p className="text-center text-sm text-gray-600 mt-2">
                                        ¿Ya tienes cuenta? <button type="button" onClick={() => switchMode('login')} className="text-[#005a4e] font-bold hover:underline">Inicia Sesión</button>
                                    </p>
                                </form>
                            )}

                            {/* Paso 2: Verificación WhatsApp Manual con Token */}
                            {step === 'verification' && (
                                <div className="animate-in slide-in-from-right-4 space-y-5 text-center">
                                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 text-left">
                                        <div className="flex items-center gap-2 mb-2">
                                            <ShieldCheck className="text-blue-600" size={20} />
                                            <h3 className="font-bold text-blue-800 text-sm">Control de Seguridad</h3>
                                        </div>
                                        <p className="text-xs text-blue-700 leading-relaxed mb-2">
                                            Para activar tu cuenta, nuestro sistema verificará que el mensaje provenga <strong>exactamente</strong> del número que registraste:
                                        </p>
                                        <div className="bg-white px-3 py-2 rounded border border-blue-200 text-center">
                                            <span className="font-mono font-bold text-gray-800 text-lg">+591 {phoneNumber}</span>
                                        </div>
                                    </div>

                                    <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 text-left space-y-2">
                                        <p className="text-xs font-bold text-gray-500 uppercase">Tu Token de sesión:</p>
                                        <div className="font-mono text-center text-xl tracking-wider font-bold text-gray-700 border-b border-dashed border-gray-300 pb-2">
                                            {activationToken}
                                        </div>
                                        <p className="text-[10px] text-gray-400 text-center">Este código se incluirá automáticamente en tu mensaje.</p>
                                    </div>

                                    <button
                                        onClick={handleOpenWhatsApp}
                                        className="w-full bg-[#25D366] hover:bg-[#128C7E] text-white py-3.5 rounded-lg font-bold transition-all shadow-lg flex items-center justify-center gap-2"
                                    >
                                        <MessageSquare size={20} />
                                        Verificar por WhatsApp
                                    </button>

                                    <p className="text-[10px] text-gray-500">
                                        Al presionar, se abrirá WhatsApp con un mensaje pre-llenado. Envíalo tal cual para activar tu cuenta al instante.
                                    </p>

                                    <div className="pt-2 border-t border-gray-100">
                                        <button
                                            onClick={handleVerificationDone}
                                            disabled={isLoading}
                                            className="w-full text-[#005a4e] font-bold text-sm hover:underline py-2"
                                        >
                                            {isLoading ? 'Verificando...' : 'Ya envié el mensaje, volver al Login'}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => setStep('form')}
                                            className="block w-full text-center text-xs text-gray-400 hover:text-gray-600 mt-2"
                                        >
                                            Corregir número de celular
                                        </button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

// --- COMPONENTE DE SEGUIMIENTO DE PEDIDOS ---
const OrderTrackingModal = ({ isOpen, onClose, user }) => {
    const [code, setCode] = useState('');
    const [status, setStatus] = useState(null); // 'idle', 'loading', 'pending', 'verified', 'not_found'
    const [orderData, setOrderData] = useState(null);

    // Mock de Historial de Compras con DATOS COMPLETOS
    const userOrders = useMemo(() => [
        {
            id: 'REC-2024',
            date: '10/01/2026',
            total: 350.50,
            items: 3,
            status: 'verified',
            deliveryType: 'pickup',
            cart: [
                { id: '1', quantity: 2, desc: 'Pistón Forjado Alta Compresión', sku: '4592K11', finalPrice: 145.00 },
                { id: '2', quantity: 1, desc: 'Pastillas Sinterizadas', sku: '8812T55', finalPrice: 60.50 }
            ]
        },
        {
            id: 'ENV-9981',
            date: '05/01/2026',
            total: 120.00,
            items: 1,
            status: 'pending',
            deliveryType: 'delivery',
            cart: [
                { id: '3', quantity: 1, desc: 'Cadena O-Ring Dorada', sku: '2291L12', finalPrice: 120.00 }
            ]
        },
        {
            id: 'ENV-8842',
            date: '28/12/2025',
            total: 85.00,
            items: 2,
            status: 'verified',
            deliveryType: 'delivery',
            cart: [
                { id: '4', quantity: 2, desc: 'Aceite Sintético 10W40', sku: 'OIL-99', finalPrice: 42.50 }
            ]
        }
    ], []);

    // Reiniciar al abrir
    useEffect(() => {
        if (isOpen) {
            setCode('');
            setStatus('idle');
            setOrderData(null);
        }
    }, [isOpen]);

    const handleTrack = (e) => {
        e.preventDefault();
        if (!code.trim()) return;

        setStatus('loading');

        // SIMULACIÓN DE LLAMADA API
        setTimeout(() => {
            const cleanCode = code.trim().toUpperCase();

            // LOGICA MOCK: Si el código termina en par -> Verificado, impar -> Pendiente
            const lastChar = cleanCode.slice(-1);
            const isNumber = !isNaN(lastChar);

            if (cleanCode.length < 5) {
                setStatus('not_found');
                return;
            }

            if (isNumber) {
                if (parseInt(lastChar) % 2 === 0) {
                    // PAR: Verificado
                    setStatus('verified');
                    setOrderData({
                        id: cleanCode,
                        date: '12/01/2026',
                        total: 350.50,
                        items: 3,
                        deliveryType: 'pickup', // default for manual tracking
                        cart: [{ id: 'm1', quantity: 3, desc: 'Repuesto Genérico', sku: 'GEN-001', finalPrice: 116.83 }]
                    });
                } else {
                    // IMPAR: Pendiente
                    setStatus('pending');
                    setOrderData({
                        id: cleanCode,
                        date: '12/01/2026',
                        total: 120.00,
                        items: 1,
                        deliveryType: 'delivery',
                        cart: [{ id: 'm2', quantity: 1, desc: 'Kit de Arrastre', sku: 'GEN-002', finalPrice: 120.00 }]
                    });
                }
            } else {
                setStatus('not_found');
            }
        }, 1500);
    };

    const handleSelectHistoryOrder = (order) => {
        setCode(order.id);
        setStatus('loading');
        setTimeout(() => {
            setStatus(order.status);
            setOrderData(order);
        }, 600); // Pequeña pausa para efecto de carga
    };

    const handleBackToList = () => {
        setStatus('idle');
        setOrderData(null);
        setCode('');
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose}></div>

            <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col animate-in zoom-in-95 duration-200 flex-1 max-h-[85vh]">
                <div className="bg-[#005a4e] text-white p-4 flex justify-between items-center shrink-0">
                    <h2 className="text-lg font-bold flex items-center gap-2">
                        <PackageSearch size={20} className="text-yellow-400" />
                        Seguimiento de Pedido
                    </h2>
                    <button onClick={onClose} className="hover:bg-white/20 p-1 rounded-full"><X size={20} /></button>
                </div>

                <div className="p-6 overflow-y-auto">
                    {/* BUSCADOR (Solo si NO hay usuario logueado o si no se ha seleccionado un pedido) */}
                    {!user && status === 'idle' && (
                        <div className="mb-6">
                            <p className="text-sm text-gray-600 mb-4">Ingresa el código de comprobante (ej: REC-1234) para ver el estado de tu compra.</p>
                            <form onSubmit={handleTrack} className="flex gap-2">
                                <input
                                    type="text"
                                    value={code}
                                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                                    placeholder="Ej. REC-8492"
                                    className="flex-1 border border-gray-300 rounded-lg px-4 py-2 uppercase font-mono focus:ring-2 focus:ring-[#005a4e] outline-none"
                                />
                                <button
                                    type="submit"
                                    disabled={status === 'loading'}
                                    className="bg-[#005a4e] text-white px-4 py-2 rounded-lg font-bold hover:bg-[#004239] disabled:opacity-50"
                                >
                                    {status === 'loading' ? <span className="animate-spin block w-5 h-5 border-2 border-white border-t-transparent rounded-full"></span> : 'Buscar'}
                                </button>
                            </form>
                        </div>
                    )}

                    {/* ESTADO LOADING */}
                    {status === 'loading' && (
                        <div className="flex flex-col items-center justify-center h-40 text-gray-400">
                            <Activity className="w-10 h-10 animate-pulse mb-2" />
                            <p>Cargando información...</p>
                        </div>
                    )}

                    {/* ESTADO NOT FOUND */}
                    {status === 'not_found' && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex flex-col items-center text-center animate-in fade-in">
                            <AlertCircle className="w-12 h-12 text-red-500 mb-2" />
                            <h3 className="font-bold text-red-800">Comprobante no encontrado</h3>
                            <p className="text-sm text-red-600 mt-1">Verifica que el código esté escrito correctamente.</p>
                            <button onClick={handleBackToList} className="mt-4 text-sm font-bold text-red-700 hover:underline">Intentar de nuevo</button>
                        </div>
                    )}

                    {/* DETALLE DEL PEDIDO (VERIFICADO O PENDIENTE) */}
                    {(status === 'verified' || status === 'pending') && orderData && (
                        <div className="animate-in slide-in-from-bottom-4">
                            {/* Cabecera del Ticket */}
                            <div className="w-full bg-white shadow-lg rounded-lg overflow-hidden border border-gray-200 relative mb-4">
                                <div className={`${status === 'verified' ? 'bg-green-600' : 'bg-yellow-500'} p-4 text-center text-white`}>
                                    {status === 'verified' ? <CheckCircle size={40} className="mx-auto mb-2" /> : <Clock size={40} className="mx-auto mb-2" />}
                                    <h2 className="font-bold text-lg uppercase tracking-wider">
                                        {status === 'verified' ? 'Pago Confirmado' : 'Pago Pendiente'}
                                    </h2>
                                    <p className="text-xs text-white/90 mt-1">GUTIERREZ-MOTORS</p>
                                </div>

                                <div className="p-5">
                                    <div className="text-center mb-5 border-b-2 border-dashed border-gray-200 pb-5">
                                        <p className="text-xs text-gray-500 uppercase font-bold mb-1">CÓDIGO DE PEDIDO</p>
                                        <div className="bg-gray-100 py-2 px-4 rounded-lg inline-block border border-gray-300">
                                            <span className="text-2xl font-mono font-black text-gray-800 tracking-widest">{orderData.id}</span>
                                        </div>
                                    </div>

                                    <div className="space-y-2 text-sm mb-4">
                                        <div className="flex justify-between">
                                            <span className="text-gray-500">Fecha:</span>
                                            <span className="font-bold text-gray-800">{orderData.date}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-500">Método:</span>
                                            <span className="font-bold uppercase text-[#005a4e]">{orderData.deliveryType === 'pickup' ? 'Recojo en Tienda' : 'Delivery'}</span>
                                        </div>
                                    </div>

                                    {/* Lista de Productos */}
                                    <div className="bg-gray-50 p-3 rounded mb-4">
                                        <p className="text-xs font-bold text-gray-400 uppercase mb-2">Productos ({orderData.items})</p>
                                        <div className="space-y-2">
                                            {orderData.cart?.map((item, idx) => (
                                                <div key={idx} className="flex justify-between text-xs border-b border-gray-200 last:border-0 pb-1 last:pb-0">
                                                    <span className="text-gray-700 w-8 font-bold">{item.quantity}x</span>
                                                    <span className="text-gray-600 flex-1 truncate pr-2">{item.desc}</span>
                                                    <span className="text-gray-800 font-medium">${(item.finalPrice * item.quantity).toFixed(2)}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="flex justify-between items-center pt-2 border-t border-dashed border-gray-300">
                                        <span className="font-bold text-gray-800">TOTAL</span>
                                        <span className="font-bold text-xl text-[#005a4e]">${orderData.total.toFixed(2)}</span>
                                    </div>
                                </div>

                                {/* Decoración Círculos */}
                                <div className="h-3 bg-gray-100 w-full relative -bottom-1.5 flex justify-between items-end px-1">
                                    {[...Array(15)].map((_, i) => (
                                        <div key={i} className="w-3 h-3 bg-white rounded-full -mb-1.5 border border-gray-200"></div>
                                    ))}
                                </div>
                            </div>

                            {user && (
                                <button
                                    onClick={handleBackToList}
                                    className="w-full text-center text-sm font-bold text-gray-500 hover:text-[#005a4e] py-2 flex items-center justify-center gap-1"
                                >
                                    <ArrowLeft size={16} /> Volver a mis pedidos
                                </button>
                            )}
                        </div>
                    )}

                    {/* LISTA DE PEDIDOS (SOLO USUARIO LOGUEADO Y STATUS IDLE) */}
                    {status === 'idle' && user ? (
                        <div className="animate-in fade-in slide-in-from-bottom-2">
                            <h3 className="font-bold text-gray-800 text-sm mb-3">Tus Pedidos Recientes</h3>
                            <div className="space-y-2">
                                {userOrders.map(order => (
                                    <div
                                        key={order.id}
                                        onClick={() => handleSelectHistoryOrder(order)}
                                        className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors flex justify-between items-center group"
                                    >
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono font-bold text-[#005a4e]">{order.id}</span>
                                                {order.status === 'verified' && <span className="text-[10px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full font-bold">Pagado</span>}
                                                {order.status === 'pending' && <span className="text-[10px] bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded-full font-bold">Pendiente</span>}
                                            </div>
                                            <div className="text-xs text-gray-500 mt-1 flex gap-2">
                                                <span className="flex items-center gap-1"><Calendar size={10} /> {order.date}</span>
                                                <span>•</span>
                                                <span>${order.total.toFixed(2)}</span>
                                            </div>
                                        </div>
                                        <ChevronRight size={16} className="text-gray-300 group-hover:text-[#005a4e]" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : null}

                    {/* Mensaje Empty State si no hay usuario y está idle (aunque el buscador ya se muestra) */}
                    {!user && status === 'idle' && (
                        <div className="flex flex-col items-center justify-center h-20 text-gray-400 text-center mt-4">
                            <ClipboardList className="w-8 h-8 mb-2 opacity-20" />
                            <p className="text-xs">Consulta el estado sin registrarte.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

// --- COMPONENTE DE CHECKOUT MULTI-PASO ---
const CheckoutModal = ({ isOpen, onClose, total, cart, onConfirmPayment }) => {
    const [step, setStep] = useState('payment'); // 'payment', 'delivery', 'receipt'
    const [orderCode, setOrderCode] = useState('');
    const [orderDate, setOrderDate] = useState('');

    // States Payment
    const [paymentMethod, setPaymentMethod] = useState('qr');
    const [file, setFile] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [copiedField, setCopiedField] = useState(null);

    // States Delivery
    const [deliveryType, setDeliveryType] = useState('pickup'); // 'pickup', 'delivery'
    const [deliveryAddress, setDeliveryAddress] = useState('');
    const [selectedStore, setSelectedStore] = useState(null);

    // States Authorized Person
    const [authorizedName, setAuthorizedName] = useState('');
    const [authorizedId, setAuthorizedId] = useState('');

    // Reset state when modal opens
    useEffect(() => {
        if (isOpen) {
            setStep('payment');
            setFile(null);
            setIsSubmitting(false);
            setPaymentMethod('qr');
            setCopiedField(null);
            setDeliveryType('pickup');
            setDeliveryAddress('');
            setSelectedStore(null);
            setAuthorizedName('');
            setAuthorizedId('');
            setOrderCode('');
        }
    }, [isOpen]);

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
        }
    };

    const handleCopy = (text, fieldId) => {
        navigator.clipboard.writeText(text);
        setCopiedField(fieldId);
        setTimeout(() => setCopiedField(null), 2000);
    };

    const handleDownloadQr = () => {
        const link = document.createElement('a');
        link.href = 'https://placehold.co/200x200/000000/ffffff?text=QR+PAGO';
        link.download = 'QR_Gutierrez_Motors.png';
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // Paso 1 -> Paso 2
    const handlePaymentSubmit = () => {
        if (!file) {
            alert("Por favor, sube el comprobante de pago.");
            return;
        }
        setIsSubmitting(true);
        setTimeout(() => {
            setIsSubmitting(false);
            setStep('delivery');
        }, 1000);
    };

    // Paso 2 -> Paso 3 (Recibo)
    const handleDeliverySubmit = () => {
        if (!authorizedName.trim() || !authorizedId.trim()) {
            alert("Por favor ingresa los datos de la persona autorizada.");
            return;
        }

        if (deliveryType === 'delivery' && !deliveryAddress.trim()) {
            alert("Por favor ingresa la dirección de entrega.");
            return;
        }
        if (deliveryType === 'pickup' && !selectedStore) {
            alert("Por favor selecciona una tienda.");
            return;
        }

        setIsSubmitting(true);

        // Simular proceso de generación de orden
        setTimeout(() => {
            // Generar Código y Fecha
            const prefix = deliveryType === 'pickup' ? 'REC' : 'ENV';
            const randomCode = `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
            const date = new Date().toLocaleString('es-BO', {
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit'
            });

            setOrderCode(randomCode);
            setOrderDate(date);
            setIsSubmitting(false);
            setStep('receipt'); // Cambiar al paso de recibo en lugar de success momentáneo
        }, 1500);
    };

    // Datos bancarios
    const bankDetails = [
        { id: 'bank', label: 'Banco', value: 'Banco Mercantil' },
        { id: 'account', label: 'Cuenta', value: '407-1234567-00' },
        { id: 'owner', label: 'Titular', value: 'Gutierrez Motors S.A.' },
        { id: 'nit', label: 'NIT', value: '1020304050' },
    ];

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => step !== 'receipt' && onClose()}></div>

            {/* Modal Content */}
            <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[95vh] animate-in zoom-in-95 duration-200">

                {/* Header (Oculto en paso de Recibo para dar estilo ticket completo) */}
                {step !== 'receipt' && (
                    <div className="bg-[#005a4e] text-white p-4 flex justify-between items-center shrink-0">
                        <h2 className="text-xl font-bold flex items-center gap-2">
                            {step === 'payment' && <CreditCard size={20} />}
                            {step === 'delivery' && <Truck size={20} />}

                            {step === 'payment' && "Pago del Pedido"}
                            {step === 'delivery' && "Coordinación de Entrega"}
                        </h2>
                        <button onClick={onClose} className="hover:bg-white/20 p-1 rounded-full transition-colors">
                            <X size={20} />
                        </button>
                    </div>
                )}

                {/* --- PASO 1: PAGO --- */}
                {step === 'payment' && (
                    <div className="p-6 overflow-y-auto flex-1">
                        <div className="mb-6 text-center">
                            <p className="text-gray-500 text-sm mb-1">Total a Pagar</p>
                            <p className="text-3xl font-bold text-[#005a4e]">${total.toFixed(2)}</p>
                        </div>

                        {/* Selección de Método */}
                        <div className="mb-6">
                            <label className="block text-sm font-bold text-gray-700 mb-3">Selecciona Método de Pago:</label>
                            <div className="grid grid-cols-2 gap-4">
                                <button
                                    onClick={() => setPaymentMethod('qr')}
                                    className={`flex flex-col items-center p-4 border rounded-lg transition-all ${paymentMethod === 'qr'
                                        ? 'border-[#005a4e] bg-[#e6f4f1] text-[#005a4e] ring-2 ring-[#005a4e] ring-offset-2'
                                        : 'border-gray-200 hover:border-gray-300 text-gray-600 hover:bg-gray-50'
                                        }`}
                                >
                                    <QrCode size={24} className="mb-2" />
                                    <span className="font-bold text-sm">Código QR</span>
                                </button>
                                <button
                                    onClick={() => setPaymentMethod('bank')}
                                    className={`flex flex-col items-center p-4 border rounded-lg transition-all ${paymentMethod === 'bank'
                                        ? 'border-[#005a4e] bg-[#e6f4f1] text-[#005a4e] ring-2 ring-[#005a4e] ring-offset-2'
                                        : 'border-gray-200 hover:border-gray-300 text-gray-600 hover:bg-gray-50'
                                        }`}
                                >
                                    <Landmark size={24} className="mb-2" />
                                    <span className="font-bold text-sm">Depósito</span>
                                </button>
                            </div>
                        </div>

                        {/* Detalles del Método */}
                        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 mb-6">
                            {paymentMethod === 'qr' ? (
                                <div className="flex flex-col items-center text-center">
                                    <p className="text-sm font-bold text-gray-700 mb-3">Escanea para pagar</p>
                                    <div className="bg-white p-2 rounded shadow-sm border border-gray-100 mb-3">
                                        <img
                                            src="https://placehold.co/200x200/000000/ffffff?text=QR+PAGO"
                                            alt="QR Code"
                                            className="w-40 h-40 object-contain"
                                        />
                                    </div>
                                    <button
                                        onClick={handleDownloadQr}
                                        className="flex items-center gap-2 text-sm text-[#005a4e] font-bold border border-[#005a4e] px-4 py-1.5 rounded-full hover:bg-[#005a4e] hover:text-white transition-colors mb-2"
                                    >
                                        <Download size={16} />
                                        Descargar QR
                                    </button>
                                    <p className="text-xs text-gray-500">Billetera Móvil / App Bancaria</p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <p className="text-sm font-bold text-gray-700 text-center mb-2">Datos Bancarios</p>
                                    <div className="space-y-2">
                                        {bankDetails.map((detail) => (
                                            <div key={detail.id} className="flex justify-between items-center text-sm border-b border-gray-200 pb-2 last:border-0 last:pb-0">
                                                <span className="text-gray-500">{detail.label}:</span>
                                                <div className="flex items-center gap-2">
                                                    <span className="font-bold text-gray-800">{detail.value}</span>
                                                    <button
                                                        onClick={() => handleCopy(detail.value, detail.id)}
                                                        className="text-gray-400 hover:text-[#005a4e] transition-colors p-1 hover:bg-gray-100 rounded"
                                                        title="Copiar"
                                                    >
                                                        {copiedField === detail.id ? (
                                                            <Check size={14} className="text-green-500" />
                                                        ) : (
                                                            <Copy size={14} />
                                                        )}
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Subir Comprobante */}
                        <div className="mb-6">
                            <label className="block text-sm font-bold text-gray-700 mb-2">Subir Comprobante:</label>
                            <div className={`border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center transition-colors cursor-pointer ${file ? 'border-[#005a4e] bg-[#e6f4f1]' : 'border-gray-300 hover:border-gray-400 bg-gray-50'}`}>
                                <input
                                    type="file"
                                    accept="image/*,.pdf"
                                    onChange={handleFileChange}
                                    className="hidden"
                                    id="file-upload"
                                />
                                <label htmlFor="file-upload" className="flex flex-col items-center cursor-pointer w-full h-full">
                                    {file ? (
                                        <>
                                            <FileText size={32} className="text-[#005a4e] mb-2" />
                                            <p className="text-sm font-medium text-[#005a4e] text-center break-all">{file.name}</p>
                                            <p className="text-xs text-gray-500 mt-1">Clic para cambiar</p>
                                        </>
                                    ) : (
                                        <>
                                            <Upload size={32} className="text-gray-400 mb-2" />
                                            <p className="text-sm text-gray-600 font-medium">Clic para subir imagen</p>
                                            <p className="text-xs text-gray-400 mt-1">JPG, PNG o PDF</p>
                                        </>
                                    )}
                                </label>
                            </div>
                        </div>

                        <div className="flex gap-3">
                            <button onClick={onClose} className="flex-1 py-3 px-4 border border-gray-300 rounded-lg text-gray-700 font-bold hover:bg-gray-50">Cancelar</button>
                            <button
                                onClick={handlePaymentSubmit}
                                disabled={!file || isSubmitting}
                                className="flex-1 py-3 px-4 bg-[#005a4e] text-white rounded-lg font-bold hover:bg-[#004239] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {isSubmitting ? <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span> : "Continuar"}
                            </button>
                        </div>
                    </div>
                )}

                {/* --- PASO 2: ENTREGA --- */}
                {step === 'delivery' && (
                    <div className="p-6 overflow-y-auto flex-1 animate-in slide-in-from-right-8 duration-300">

                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6 flex gap-3 items-start">
                            <Clock className="text-yellow-600 w-6 h-6 shrink-0 mt-0.5" />
                            <div>
                                <h4 className="font-bold text-yellow-800 text-sm">Pago en proceso de verificación</h4>
                                <p className="text-xs text-yellow-700 mt-1 leading-relaxed">
                                    Hemos recibido tu comprobante. La entrega o recojo se habilitará únicamente <strong>después de validar la transacción</strong>.
                                </p>
                            </div>
                        </div>

                        {/* DATOS DE PERSONA AUTORIZADA */}
                        <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm mb-6">
                            <h4 className="font-bold text-gray-800 text-sm mb-3 flex items-center gap-2">
                                <UserCheck size={18} className="text-[#005a4e]" />
                                Datos de quien recibe/recoge
                            </h4>

                            <div className="bg-orange-50 border border-orange-200 rounded-md p-3 mb-4 text-xs text-orange-800 flex gap-2">
                                <AlertTriangle size={16} className="shrink-0" />
                                <p><strong>ATENCIÓN:</strong> Solo se entregará a la persona con este Carnet de Identidad.</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-600 mb-1">Nombre Completo</label>
                                    <input
                                        type="text"
                                        value={authorizedName}
                                        onChange={(e) => setAuthorizedName(e.target.value)}
                                        className="w-full border border-gray-300 rounded p-2 text-sm focus:ring-2 focus:ring-[#005a4e] outline-none"
                                        placeholder="Ej. Juan Pérez"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-600 mb-1">Carnet de Identidad</label>
                                    <input
                                        type="text"
                                        value={authorizedId}
                                        onChange={(e) => setAuthorizedId(e.target.value)}
                                        className="w-full border border-gray-300 rounded p-2 text-sm focus:ring-2 focus:ring-[#005a4e] outline-none"
                                        placeholder="Ej. 1234567 SC"
                                    />
                                </div>
                            </div>
                        </div>

                        <label className="block text-sm font-bold text-gray-700 mb-3">Elige modalidad de entrega:</label>

                        <div className="grid grid-cols-2 gap-4 mb-6">
                            <button
                                onClick={() => setDeliveryType('pickup')}
                                className={`flex flex-col items-center p-4 border rounded-lg transition-all ${deliveryType === 'pickup'
                                    ? 'border-[#005a4e] bg-[#e6f4f1] text-[#005a4e] ring-2 ring-[#005a4e] ring-offset-2'
                                    : 'border-gray-200 hover:border-gray-300 text-gray-600'
                                    }`}
                            >
                                <Store size={28} className="mb-2" />
                                <span className="font-bold text-sm">Recojo</span>
                                <span className="text-[10px] text-gray-500">Gratis</span>
                            </button>
                            <button
                                onClick={() => setDeliveryType('delivery')}
                                className={`flex flex-col items-center p-4 border rounded-lg transition-all ${deliveryType === 'delivery'
                                    ? 'border-[#005a4e] bg-[#e6f4f1] text-[#005a4e] ring-2 ring-[#005a4e] ring-offset-2'
                                    : 'border-gray-200 hover:border-gray-300 text-gray-600'
                                    }`}
                            >
                                <Truck size={28} className="mb-2" />
                                <span className="font-bold text-sm">Delivery</span>
                                <span className="text-[10px] text-gray-500">Costo extra</span>
                            </button>
                        </div>

                        {deliveryType === 'pickup' && (
                            <div className="space-y-3 animate-in fade-in">
                                <p className="text-sm font-bold text-gray-700">Selecciona la sucursal:</p>
                                {STORES.map(store => (
                                    <div
                                        key={store.id}
                                        onClick={() => setSelectedStore(store.id)}
                                        className={`border rounded-lg p-3 flex items-start gap-3 cursor-pointer transition-all ${selectedStore === store.id ? 'border-[#005a4e] bg-gray-50 ring-1 ring-[#005a4e]' : 'border-gray-200'}`}
                                    >
                                        <div className={`p-2 rounded-full shrink-0 ${selectedStore === store.id ? 'bg-[#005a4e] text-white' : 'bg-gray-100 text-gray-400'}`}>
                                            <MapPin size={16} />
                                        </div>
                                        <div>
                                            <p className="font-bold text-gray-800 text-sm">{store.name}</p>
                                            <p className="text-xs text-gray-500">{store.address}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {deliveryType === 'delivery' && (
                            <div className="space-y-4 animate-in fade-in">
                                <div className="bg-blue-50 border border-blue-100 p-3 rounded text-xs text-blue-800 flex gap-2">
                                    <Info size={16} className="shrink-0" />
                                    <span>El costo de envío se coordina y paga al recibir el producto.</span>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 mb-1">Dirección de Entrega:</label>
                                    <textarea
                                        className="w-full border border-gray-300 rounded p-2 text-sm focus:ring-2 focus:ring-[#005a4e] outline-none"
                                        rows="3"
                                        placeholder="Calle, número, zona, referencia..."
                                        value={deliveryAddress}
                                        onChange={(e) => setDeliveryAddress(e.target.value)}
                                    ></textarea>
                                </div>
                            </div>
                        )}

                        <div className="mt-8 flex gap-3">
                            <button onClick={() => setStep('payment')} className="px-4 py-2 text-gray-500 font-bold text-sm hover:underline">Atrás</button>
                            <button
                                onClick={handleDeliverySubmit}
                                disabled={isSubmitting}
                                className="flex-1 py-3 px-4 bg-[#005a4e] text-white rounded-lg font-bold hover:bg-[#004239] transition-all flex items-center justify-center gap-2 shadow-lg"
                            >
                                {isSubmitting ? (
                                    <>
                                        <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span>
                                        Generando...
                                    </>
                                ) : (
                                    <>Finalizar Pedido <Check size={18} /></>
                                )}
                            </button>
                        </div>
                    </div>
                )}

                {/* --- PASO 3: COMPROBANTE DE COMPRA (RECEIPT) --- */}
                {step === 'receipt' && (
                    <div className="bg-gray-100 flex-1 overflow-y-auto p-4 flex flex-col items-center">
                        {/* TICKET CONTAINER */}
                        <div className="w-full bg-white shadow-lg rounded-lg overflow-hidden relative">
                            {/* Borde dentado superior simulado con CSS o simple borde */}
                            <div className="bg-[#005a4e] p-4 text-center text-white">
                                <CheckCircle size={40} className="mx-auto mb-2 text-yellow-400" />
                                <h2 className="font-bold text-lg uppercase tracking-wider">Comprobante de Pedido</h2>
                                <p className="text-xs text-white/80 mt-1">GUTIERREZ-MOTORS</p>
                            </div>

                            <div className="p-6">
                                {/* CÓDIGO PRINCIPAL */}
                                <div className="text-center mb-6 border-b-2 border-dashed border-gray-200 pb-6">
                                    <p className="text-xs text-gray-500 uppercase font-bold mb-1">
                                        {deliveryType === 'pickup' ? 'CÓDIGO DE RECOJO' : 'CÓDIGO DE ENVÍO'}
                                    </p>
                                    <div className="bg-gray-100 py-3 px-6 rounded-lg inline-block border border-gray-300">
                                        <span className="text-3xl font-mono font-black text-gray-800 tracking-widest">
                                            {orderCode}
                                        </span>
                                    </div>
                                    <p className="text-[10px] text-gray-400 mt-2">Presenta este código al {deliveryType === 'pickup' ? 'recoger' : 'recibir'} tu pedido.</p>
                                </div>

                                {/* DETALLES */}
                                <div className="space-y-3 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-gray-500 flex items-center gap-1"><Calendar size={14} /> Fecha:</span>
                                        <span className="font-bold text-gray-800">{orderDate}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500 flex items-center gap-1"><UserCheck size={14} /> Cliente:</span>
                                        <span className="font-bold text-gray-800 text-right">{authorizedName}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">CI Autorizado:</span>
                                        <span className="font-mono text-gray-800">{authorizedId}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Método Entrega:</span>
                                        <span className="font-bold text-[#005a4e] uppercase">{deliveryType === 'pickup' ? 'Recojo en Tienda' : 'Delivery'}</span>
                                    </div>

                                    {/* LISTA DE PRODUCTOS */}
                                    <div className="my-4 border-t border-dashed border-gray-200 pt-3">
                                        <p className="text-xs font-bold text-gray-400 uppercase mb-2 flex items-center gap-1"><ShoppingBag size={12} /> Detalle de Productos</p>
                                        <div className="space-y-3 bg-gray-50 p-2 rounded">
                                            {cart.map((item) => (
                                                <div key={item.id} className="flex justify-between text-xs items-start border-b border-gray-100 last:border-0 pb-1 last:pb-0">
                                                    <div className="flex gap-2">
                                                        <span className="font-bold text-gray-800 min-w-[20px] pt-0.5">{item.quantity}x</span>
                                                        <div className="flex flex-col">
                                                            <span className="font-medium text-gray-800 truncate max-w-[150px] sm:max-w-[180px]" title={item.desc}>
                                                                {item.desc}
                                                            </span>
                                                            <span className="text-[10px] text-gray-500">
                                                                ID: {item.sku}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <span className="font-medium text-gray-800 shrink-0 pt-0.5">${(item.finalPrice * item.quantity).toFixed(2)}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="border-t border-dashed border-gray-200 my-2 pt-2 flex justify-between text-base">
                                        <span className="font-bold text-gray-800">TOTAL PAGADO</span>
                                        <span className="font-bold text-[#005a4e]">${total.toFixed(2)}</span>
                                    </div>
                                </div>

                                {/* ESTADO */}
                                <div className="mt-6 bg-yellow-50 border border-yellow-100 p-3 rounded text-center">
                                    <p className="text-xs text-yellow-800 font-bold flex items-center justify-center gap-1">
                                        <Clock size={12} /> PAGO EN VERIFICACIÓN
                                    </p>
                                </div>
                            </div>

                            {/* DECORACIÓN TICKET (Circulos abajo) */}
                            <div className="h-4 bg-gray-100 w-full relative -bottom-2 flex justify-between items-end px-2">
                                {[...Array(12)].map((_, i) => (
                                    <div key={i} className="w-4 h-4 bg-gray-100 rounded-full -mb-2"></div>
                                ))}
                            </div>
                        </div>

                        {/* BOTONES ACCIÓN */}
                        <div className="w-full mt-6 space-y-3">
                            <button className="w-full bg-white border border-gray-300 text-gray-700 py-3 rounded-lg font-bold shadow-sm hover:bg-gray-50 flex items-center justify-center gap-2">
                                <Printer size={18} /> Guardar Comprobante
                            </button>

                            <button
                                onClick={onConfirmPayment}
                                className="w-full bg-[#005a4e] text-white py-3 rounded-lg font-bold shadow-lg hover:bg-[#004239] transition-all flex items-center justify-center gap-2"
                            >
                                Entendido, Finalizar <ChevronRight size={18} />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

const CartDrawer = ({ isOpen, onClose, cart, removeFromCart, updateQuantity, onCheckout }) => {
    const total = cart.reduce((acc, item) => acc + (item.finalPrice * item.quantity), 0);

    return (
        <>
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/60 z-[60] backdrop-blur-sm transition-opacity"
                    onClick={onClose}
                />
            )}

            <div
                className={`fixed top-0 right-0 h-full w-full sm:w-[400px] bg-white z-[70] shadow-2xl transform transition-transform duration-300 ease-in-out flex flex-col ${isOpen ? 'translate-x-0' : 'translate-x-full'
                    }`}
            >
                <div className="p-4 bg-[#005a4e] text-white flex justify-between items-center shadow-md">
                    <h2 className="text-lg font-bold flex items-center gap-2">
                        <ShoppingCart size={20} />
                        Tu Carrito
                    </h2>
                    <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-full transition-colors">
                        <X size={24} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
                    {cart.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-gray-400">
                            <ShoppingCart size={64} className="mb-4 opacity-20" />
                            <p className="text-lg font-medium">Tu carrito está vacío</p>
                            <p className="text-sm">Agrega repuestos para comenzar</p>
                            <button onClick={onClose} className="mt-6 text-[#005a4e] font-bold hover:underline">
                                Volver al catálogo
                            </button>
                        </div>
                    ) : (
                        cart.map((item) => (
                            <div key={item.id} className="bg-white p-3 rounded-lg shadow-sm border border-gray-200 flex gap-3 animate-in fade-in slide-in-from-right-4">
                                <div className="w-16 h-16 bg-gray-100 rounded overflow-hidden shrink-0">
                                    <img src={item.image} alt={item.desc} className="w-full h-full object-cover mix-blend-multiply" />
                                </div>
                                <div className="flex-1 min-w-0 flex flex-col justify-between">
                                    <div className="flex justify-between items-start">
                                        <h4 className="font-bold text-gray-800 text-sm truncate pr-2" title={item.desc}>{item.desc}</h4>
                                        <button
                                            onClick={() => removeFromCart(item.id)}
                                            className="text-gray-400 hover:text-red-500 transition-colors p-1"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                    <p className="text-xs text-gray-500 mb-1">SKU: {item.sku}</p>

                                    <div className="flex justify-between items-center mt-1">
                                        <div className="flex items-center border border-gray-300 rounded overflow-hidden h-7">
                                            <button
                                                className="px-2 bg-gray-50 hover:bg-gray-200 text-gray-600 transition-colors h-full flex items-center justify-center"
                                                onClick={() => updateQuantity(item.id, -1)}
                                                disabled={item.quantity <= 1}
                                            >
                                                <Minus size={12} />
                                            </button>
                                            <span className="px-2 text-xs font-bold w-6 text-center">{item.quantity}</span>
                                            <button
                                                className="px-2 bg-gray-50 hover:bg-gray-200 text-gray-600 transition-colors h-full flex items-center justify-center"
                                                onClick={() => updateQuantity(item.id, 1)}
                                            >
                                                <Plus size={12} />
                                            </button>
                                        </div>

                                        <div className="flex flex-col items-end">
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold text-[#005a4e]">${(item.finalPrice * item.quantity).toFixed(2)}</span>
                                            </div>
                                            {item.discount > 0 && (
                                                <span className="text-[10px] text-red-500">
                                                    (Unit: ${item.finalPrice.toFixed(2)})
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <div className="p-4 bg-white border-t border-gray-200 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                    <div className="flex justify-between items-center mb-2 text-gray-600">
                        <span>Subtotal</span>
                        <span>${total.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center mb-6 text-xl font-bold text-[#005a4e]">
                        <span>Total a Pagar</span>
                        <span>${total.toFixed(2)}</span>
                    </div>
                    <button
                        disabled={cart.length === 0}
                        className="w-full bg-[#005a4e] hover:bg-[#004239] disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-3 rounded-lg font-bold shadow-lg transition-all flex items-center justify-center gap-2"
                        onClick={onCheckout}
                    >
                        Proceder al Pago <ChevronRight size={18} />
                    </button>
                </div>
            </div>
        </>
    );
};

const BrandGrid = ({ brands, onSelectBrand }) => (
    <div className="p-8 max-w-[1600px] mx-auto animate-in fade-in duration-500">
        <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-[#005a4e] mb-2 flex items-center justify-center gap-3">
                <Bike size={32} />
                Selecciona tu Marca
            </h2>
            <p className="text-gray-600">Encuentra repuestos específicos compatibles con tu motocicleta</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {brands.map((brand) => (
                <button
                    key={brand.id}
                    onClick={() => onSelectBrand(brand)}
                    className="group relative bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-xl transition-all duration-300 flex flex-col items-center hover:-translate-y-1"
                >
                    <div className="w-full h-40 bg-gray-50 flex items-center justify-center p-6 overflow-hidden">
                        <img
                            src={brand.image}
                            alt={brand.name}
                            className="w-full h-full object-contain mix-blend-multiply group-hover:scale-110 transition-transform duration-500"
                        />
                    </div>
                    <div className="w-full p-4 bg-white border-t border-gray-100 flex items-center justify-between group-hover:bg-[#005a4e] group-hover:text-white transition-colors">
                        <span className="font-bold text-lg">{brand.name}</span>
                        <ChevronRight className="opacity-0 group-hover:opacity-100 transition-opacity transform group-hover:translate-x-1" />
                    </div>
                </button>
            ))}
        </div>
    </div>
);

const Sidebar = ({ systems, selectedCategory, onSelectCategory, onSelectSubCategory, activeSubCategory, brandName }) => (
    <nav className="w-64 bg-gray-50 border-r border-gray-300 hidden md:block overflow-y-auto h-[calc(100vh-64px)] shrink-0 text-sm">
        <div className="p-4 font-bold text-[#005a4e] bg-yellow-100 border-b border-yellow-200 flex items-center gap-2 sticky top-0 z-10">
            <Settings size={16} />
            Sistemas para {brandName}
        </div>
        <ul>
            {systems.map((system) => (
                <li key={system.id}>
                    <button
                        onClick={() => onSelectCategory(system.id)}
                        className={`w-full text-left px-4 py-3 flex items-center justify-between hover:bg-white hover:text-[#005a4e] transition-colors border-b border-gray-100 ${selectedCategory === system.id ? 'bg-white text-[#005a4e] font-bold border-l-4 border-[#005a4e]' : 'text-gray-700'
                            }`}
                    >
                        <span className="flex items-center gap-3">
                            <span className={`opacity-70 ${selectedCategory === system.id ? 'text-[#005a4e]' : ''}`}>{system.icon}</span>
                            {system.name}
                        </span>
                        {selectedCategory === system.id ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>

                    {selectedCategory === system.id && (
                        <ul className="bg-gray-100 shadow-inner animate-in slide-in-from-top-2 duration-200">
                            {system.subcategories.map((sub) => (
                                <li key={sub.id}>
                                    <button
                                        onClick={() => onSelectSubCategory(sub.id)}
                                        className={`w-full text-left pl-14 pr-4 py-2 text-xs hover:text-[#005a4e] transition-colors ${activeSubCategory === sub.id ? 'text-[#005a4e] font-bold bg-[#e6f4f1]' : 'text-gray-600'
                                            }`}
                                    >
                                        {sub.name}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </li>
            ))}
        </ul>
    </nav>
);

const VisualCategoryGrid = ({ systems, onSelectCategory, brandName }) => (
    <div className="p-8 animate-in fade-in duration-500">
        <h2 className="text-2xl font-bold text-[#005a4e] mb-2">
            Explorar Sistemas
        </h2>
        <p className="text-gray-500 mb-8 border-b border-gray-200 pb-4">
            Mostrando categorías de repuestos compatibles con <span className="font-bold text-gray-800">{brandName}</span>
        </p>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
            {systems.map((system) => (
                <button
                    key={system.id}
                    onClick={() => onSelectCategory(system.id)}
                    className="group flex flex-col items-center text-center p-6 border border-gray-200 bg-white hover:border-[#005a4e] hover:shadow-lg rounded-lg transition-all"
                >
                    <div className="w-20 h-20 flex items-center justify-center bg-gray-50 rounded-full mb-4 group-hover:bg-[#e6f4f1] transition-colors text-gray-500 group-hover:text-[#005a4e]">
                        {React.cloneElement(system.icon, { className: "w-10 h-10" })}
                    </div>
                    <span className="font-bold text-gray-800 group-hover:text-[#005a4e]">
                        {system.name}
                    </span>
                    <div className="mt-3 text-xs text-gray-400 group-hover:text-gray-600">
                        Ver {system.subcategories.length} subcategorías
                    </div>
                </button>
            ))}
        </div>
    </div>
);

const ProductGridView = ({ products, specKeys, addToCart }) => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        {products.map((product) => {
            const hasDiscount = product.discount > 0;
            const finalPrice = calculateFinalPrice(product.price, product.discount);

            return (
                <div key={product.id} className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow flex flex-col h-full group">
                    <div className="relative h-48 w-full bg-gray-50 border-b border-gray-100 rounded-t-lg overflow-hidden p-4">
                        <img
                            src={product.image}
                            alt={product.desc}
                            className="w-full h-full object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-300"
                            onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/400x300/f3f4f6/9ca3af?text=N/A'; }}
                        />
                        {hasDiscount && (
                            <div className="absolute top-2 right-2 bg-red-600 text-white text-xs font-bold px-2 py-1 rounded flex items-center gap-1 shadow-sm z-10">
                                <Tag size={12} />
                                {product.discount}% OFF
                            </div>
                        )}
                        <div className={`absolute top-2 left-2 text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wide z-10 ${product.brandId === 'universal' ? 'bg-yellow-400 text-black' : 'bg-black/80 text-white'
                            }`}>
                            {product.brandId === 'universal' ? 'Universal' : product.brandId}
                        </div>
                    </div>

                    <div className="p-4 flex-1 flex flex-col">
                        <div className="flex justify-between items-start mb-2">
                            <span className="font-mono text-xs font-bold text-[#005a4e] bg-[#e6f4f1] px-2 py-0.5 rounded">
                                SKU: {product.sku}
                            </span>
                        </div>

                        <h3 className="font-bold text-gray-800 text-lg leading-tight mb-2 group-hover:text-[#005a4e] transition-colors">
                            {product.desc}
                        </h3>

                        <div className="mb-4 flex-1">
                            <ul className="text-xs text-gray-600 space-y-1">
                                {specKeys.slice(0, 3).map(key => (
                                    <li key={key} className="flex justify-between border-b border-gray-100 pb-1">
                                        <span className="capitalize text-gray-500">{key === 'bore' ? 'Diámetro' : key}:</span>
                                        <span className="font-medium text-gray-800">{product[key]}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="mt-auto pt-3 border-t border-gray-100 flex items-end justify-between">
                            <div>
                                {hasDiscount && (
                                    <span className="block text-xs text-gray-400 line-through">
                                        ${product.price.toFixed(2)}
                                    </span>
                                )}
                                <div className="flex items-baseline gap-1">
                                    <span className={`text-xl font-bold ${hasDiscount ? 'text-red-700' : 'text-gray-900'}`}>
                                        ${finalPrice.toFixed(2)}
                                    </span>
                                </div>
                            </div>
                            <button
                                onClick={() => addToCart({ ...product, finalPrice })}
                                className="bg-[#005a4e] text-white text-sm font-bold px-4 py-2 rounded shadow-sm hover:bg-[#004239] hover:shadow-md transition-all active:scale-95 flex items-center gap-2"
                            >
                                <ShoppingCart size={14} />
                                Añadir
                            </button>
                        </div>
                    </div>
                </div>
            );
        })}
    </div>
);

const ProductContainer = ({ products, categoryName, addToCart, brandName }) => {
    if (!products || products.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-96 bg-gray-50 rounded-lg border border-dashed border-gray-300 m-8 animate-in fade-in">
                <div className="bg-gray-100 p-4 rounded-full mb-4">
                    <Info className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="font-bold text-lg text-gray-700">No hay productos disponibles</h3>
                <p className="text-gray-500 mt-1 max-w-md text-center">
                    No encontramos repuestos en esta categoría compatibles con <span className="font-bold">{brandName}</span>.
                </p>
                <button className="mt-4 text-[#005a4e] hover:underline text-sm font-medium">
                    Ver todos los repuestos universales
                </button>
            </div>
        );
    }

    const specKeys = Object.keys(products[0]).filter(k => !['id', 'sku', 'desc', 'price', 'name', 'image', 'discount', 'brandId'].includes(k));

    return (
        <div className="p-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 pb-4 border-b border-gray-200">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        {categoryName}
                    </h2>
                    <p className="text-sm text-gray-600 mt-1">
                        {products.length} resultados compatibles con {brandName}
                    </p>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-500 bg-gray-50 px-3 py-1 rounded border border-gray-200">
                    <Filter size={14} />
                    <span>Filtro de compatibilidad activo: <strong>{brandName}</strong></span>
                </div>
            </div>
            <ProductGridView products={products} specKeys={specKeys} addToCart={addToCart} />
        </div>
    );
};

// --- APP PRINCIPAL ---

export default function App() {
    // State
    const [selectedBrand, setSelectedBrand] = useState(null);
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [selectedSubCategory, setSelectedSubCategory] = useState(null);
    const [cart, setCart] = useState([]);
    const [user, setUser] = useState(null); // Estado de usuario (simulado)
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
    const [isTrackingOpen, setIsTrackingOpen] = useState(false);
    const [isAuthOpen, setIsAuthOpen] = useState(false); // Estado para modal Auth
    const [searchQuery, setSearchQuery] = useState('');
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [showAddedToast, setShowAddedToast] = useState(false);

    // Handlers
    const handleBrandSelect = (brand) => {
        setSelectedBrand(brand);
        setSelectedCategory(null);
        setSelectedSubCategory(null);
    };

    const handleBackToBrands = () => {
        setSelectedBrand(null);
        setSelectedCategory(null);
        setSelectedSubCategory(null);
    };

    const handleCategorySelect = (catId) => {
        setSelectedCategory(catId);
        setSelectedSubCategory(null);
        setIsMobileMenuOpen(false);
    };

    const handleSubCategorySelect = (subId) => {
        setSelectedSubCategory(subId);
        setIsMobileMenuOpen(false);
    };

    // Función actualizada para agregar al carrito agrupando
    const addToCart = (product) => {
        setCart(prevCart => {
            const existingItemIndex = prevCart.findIndex(item => item.id === product.id);

            if (existingItemIndex > -1) {
                // Si existe, aumentamos la cantidad
                const newCart = [...prevCart];
                newCart[existingItemIndex] = {
                    ...newCart[existingItemIndex],
                    quantity: newCart[existingItemIndex].quantity + 1
                };
                return newCart;
            } else {
                // Si no existe, agregamos con cantidad 1
                return [...prevCart, { ...product, quantity: 1 }];
            }
        });

        setIsCartOpen(true);
        setShowAddedToast(true);
        setTimeout(() => setShowAddedToast(false), 2000);
    };

    const removeFromCart = (productId) => {
        setCart(prevCart => prevCart.filter(item => item.id !== productId));
    };

    const updateQuantity = (productId, delta) => {
        setCart(prevCart => {
            return prevCart.map(item => {
                if (item.id === productId) {
                    const newQuantity = item.quantity + delta;
                    if (newQuantity < 1) return item;
                    return { ...item, quantity: newQuantity };
                }
                return item;
            });
        });
    };

    // --- MANEJO DEL CHECKOUT ---
    const handleCheckoutStart = () => {
        setIsCartOpen(false); // Cerramos el carrito
        setIsCheckoutOpen(true); // Abrimos el modal de pago
    };

    const handleConfirmPayment = () => {
        setIsCheckoutOpen(false);
        setCart([]); // Limpiamos el carrito
    };

    // --- MANEJO DE AUTH ---
    const handleLogin = (userData) => {
        setUser(userData);
        setIsAuthOpen(false);
    };

    const handleLogout = () => {
        setUser(null);
    };

    // Calculamos el número total de items (suma de cantidades)
    const totalCartItems = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);
    const totalCartPrice = useMemo(() => cart.reduce((acc, item) => acc + (item.finalPrice * item.quantity), 0), [cart]);

    // Filter Logic
    const displayedProducts = useMemo(() => {
        if (!selectedSubCategory) return [];

        let products = PRODUCTS[selectedSubCategory] || [];

        // 1. Filtrar por Marca (o Universal)
        products = products.filter(p =>
            p.brandId === selectedBrand.id || p.brandId === 'universal'
        );

        // 2. Filtrar por Búsqueda (si existe)
        if (searchQuery) {
            const lowerQ = searchQuery.toLowerCase();
            products = products.filter(p =>
                p.desc.toLowerCase().includes(lowerQ) ||
                p.sku.toLowerCase().includes(lowerQ) ||
                p.model.toLowerCase().includes(lowerQ)
            );
        }

        return products;
    }, [selectedSubCategory, selectedBrand, searchQuery]);

    // Helpers for display names
    const currentCategoryName = useMemo(() => {
        const sys = SYSTEMS.find(s => s.id === selectedCategory);
        return sys ? sys.name : '';
    }, [selectedCategory]);

    const currentSubName = useMemo(() => {
        if (!selectedCategory || !selectedSubCategory) return '';
        const sys = SYSTEMS.find(s => s.id === selectedCategory);
        const sub = sys?.subcategories.find(s => s.id === selectedSubCategory);
        return sub ? sub.name : '';
    }, [selectedCategory, selectedSubCategory]);

    return (
        <div className="min-h-screen bg-white font-sans text-gray-900 flex flex-col relative overflow-hidden">
            {/* Header */}
            <Header
                cartCount={totalCartItems}
                onSearch={setSearchQuery}
                onOpenCart={() => setIsCartOpen(true)}
                onOpenTracking={() => setIsTrackingOpen(true)}
                onOpenAuth={() => setIsAuthOpen(true)} // Handler para abrir modal
                onLogout={handleLogout}
                user={user} // Pasamos el usuario
            />

            {/* Cart Drawer */}
            <CartDrawer
                isOpen={isCartOpen}
                onClose={() => setIsCartOpen(false)}
                cart={cart}
                removeFromCart={removeFromCart}
                updateQuantity={updateQuantity}
                onCheckout={handleCheckoutStart}
            />

            {/* Modal de Checkout */}
            <CheckoutModal
                isOpen={isCheckoutOpen}
                onClose={() => setIsCheckoutOpen(false)}
                total={totalCartPrice}
                cart={cart}
                onConfirmPayment={handleConfirmPayment}
            />

            {/* Modal de Rastreo */}
            <OrderTrackingModal
                isOpen={isTrackingOpen}
                onClose={() => setIsTrackingOpen(false)}
                user={user}
            />

            {/* Modal de Auth (NUEVO) */}
            <AuthModal
                isOpen={isAuthOpen}
                onClose={() => setIsAuthOpen(false)}
                onLogin={handleLogin}
            />

            {/* Toast Notification */}
            {showAddedToast && (
                <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 z-[80] bg-gray-900 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2 text-sm animate-in slide-in-from-bottom-5 fade-in">
                    <CheckCircle size={16} className="text-green-400" />
                    Producto agregado al carrito
                </div>
            )}

            <div className="flex flex-1 max-w-[1600px] mx-auto w-full relative h-[calc(100vh-64px)]">

                {/* 1. BRAND SELECTION SCREEN */}
                {!selectedBrand && (
                    <main className="flex-1 w-full bg-gray-50/50 overflow-y-auto">
                        <BrandGrid brands={BRANDS} onSelectBrand={handleBrandSelect} />
                    </main>
                )}

                {/* 2. MAIN APP SCREEN */}
                {selectedBrand && (
                    <>
                        {/* Mobile Sidebar Toggle */}
                        <button
                            className="md:hidden fixed bottom-4 right-4 z-40 bg-[#005a4e] text-white p-3 rounded-full shadow-lg hover:bg-[#004239]"
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        >
                            {isMobileMenuOpen ? <X /> : <Menu />}
                        </button>

                        {/* Sidebar Navigation */}
                        <div className={`
                            fixed md:relative top-0 left-0 h-full z-30 bg-white md:bg-transparent transition-transform duration-300 border-r border-gray-200 shadow-xl md:shadow-none
                            ${isMobileMenuOpen ? 'translate-x-0 w-64' : '-translate-x-full md:translate-x-0 w-0 md:w-auto'}
                        `}>
                            <Sidebar
                                systems={SYSTEMS}
                                brandName={selectedBrand.name}
                                selectedCategory={selectedCategory}
                                activeSubCategory={selectedSubCategory}
                                onSelectCategory={handleCategorySelect}
                                onSelectSubCategory={handleSubCategorySelect}
                            />
                        </div>

                        {/* Main Content Area */}
                        <main className="flex-1 overflow-y-auto w-full bg-white scroll-smooth">
                            {/* Breadcrumbs / Navigation Bar */}
                            <div className="px-6 py-4 bg-white border-b border-gray-200 flex items-center justify-between sticky top-0 z-20 shadow-sm/50 backdrop-blur-sm bg-white/90">
                                <div className="flex items-center gap-2 text-sm text-gray-600 flex-wrap">
                                    <button
                                        onClick={handleBackToBrands}
                                        className="flex items-center gap-1 hover:text-[#005a4e] hover:underline font-medium"
                                    >
                                        <ArrowLeft size={14} />
                                        Inicio
                                    </button>

                                    <ChevronRight size={14} className="text-gray-400" />

                                    <span className="font-bold text-[#005a4e] bg-[#e6f4f1] px-2 py-0.5 rounded flex items-center gap-1">
                                        {selectedBrand.name}
                                    </span>

                                    {selectedCategory && (
                                        <>
                                            <ChevronRight size={14} className="text-gray-400" />
                                            <span className={!selectedSubCategory ? 'font-bold text-gray-900' : ''}>
                                                {currentCategoryName}
                                            </span>
                                        </>
                                    )}
                                    {selectedSubCategory && (
                                        <>
                                            <ChevronRight size={14} className="text-gray-400" />
                                            <span className="font-bold text-gray-900">{currentSubName}</span>
                                        </>
                                    )}
                                </div>
                                <button
                                    onClick={handleBackToBrands}
                                    className="hidden sm:block text-xs text-[#005a4e] border border-[#005a4e] px-3 py-1 rounded hover:bg-[#005a4e] hover:text-white transition-colors"
                                >
                                    Cambiar Moto
                                </button>
                            </div>

                            {/* Content Switcher */}
                            {!selectedCategory ? (
                                <VisualCategoryGrid
                                    systems={SYSTEMS}
                                    onSelectCategory={handleCategorySelect}
                                    brandName={selectedBrand.name}
                                />
                            ) : (
                                <ProductContainer
                                    products={displayedProducts}
                                    categoryName={currentSubName || currentCategoryName}
                                    brandName={selectedBrand.name}
                                    addToCart={addToCart}
                                />
                            )}
                        </main>
                    </>
                )}
            </div>
        </div>
    );
}