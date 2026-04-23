import React, { useState, useEffect } from 'react';
import { X, User, UserPlus, Lock, Eye, EyeOff, ShieldCheck, MessageSquare, ArrowLeft, Clock, CheckCircle } from 'lucide-react';
import { loginUser, checkUserExists } from '../services/authService';

const AuthModal = ({ isOpen, onClose, onLogin }) => {
    const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup' | 'forgot_password'
    const [step, setStep] = useState('form'); // 'form' | 'verification' | 'pending'
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    // Form States
    const [phoneNumber, setPhoneNumber] = useState('');
    const [password, setPassword] = useState('');
    const [userName, setUserName] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [activationToken, setActivationToken] = useState('');
    const [resetToken, setResetToken] = useState('');

    // BUSINESS_PHONE is now managed by Cloudflare Worker
    const GOOGLE_SCRIPT_URL = import.meta.env.VITE_GOOGLE_SCRIPT_URL;

    // Resetear al abrir
    useEffect(() => {
        if (isOpen) {
            setAuthMode('login');
            setStep('form');
            setIsLoading(false);
            setError('');
            setPhoneNumber('');
            setPassword('');
            setUserName('');
            setShowPassword(false);
            setActivationToken('');
        }
    }, [isOpen]);

    // Cambiar entre Login, Registro y Olvido
    const switchMode = (mode) => {
        setAuthMode(mode);
        setStep('form');
        setError('');
        setPassword('');
    };

    // Helper para generar email falso
    const getFakeEmail = (phone) => `${phone}@efrymotors.com`;

    // --- MANEJADORES ---
    const handleLoginSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (phoneNumber.length < 8) {
            setError('Ingresa un número válido (8 dígitos)');
            return;
        }

        setIsLoading(true);

        try {
            const fakeEmail = getFakeEmail(phoneNumber);
            const user = await loginUser(fakeEmail, password);
            // Pass user data to update App state immediately
            onLogin({
                name: user.displayName || phoneNumber,
                email: user.email,
                uid: user.uid
            });
        } catch (err) {
            console.error(err);
            if (err.code === 'auth/invalid-credential') {
                setError('Número o contraseña incorrectos.');
            } else {
                setError('Error al iniciar sesión. Intenta nuevamente.');
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleSignupFormSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!userName.trim()) {
            setError('Ingresa tu nombre completo');
            return;
        }
        if (phoneNumber.length < 8) {
            setError('Ingresa un número válido de celular');
            return;
        }
        if (password.length < 6) {
            setError('La contraseña debe tener al menos 6 caracteres');
            return;
        }

        setIsLoading(true);

        try {
            // 1. VERIFICAR EN FIREBASE (AUTHENTICATOR)
            // Generamos el email falso usado en el sistema
            const fakeEmail = getFakeEmail(phoneNumber);

            const existsInFirebase = await checkUserExists(fakeEmail);

            if (existsInFirebase) {
                setError('Este número ya está registrado. Por favor inicia sesión.');
                setIsLoading(false);
                return;
            }

            // 2. VERIFICAR EN GOOGLE SHEET (PROCESO DE VERIFICACIÓN)
            // Llamamos al Script con action: 'check_phone'
            const formData = new URLSearchParams();
            formData.append('action', 'check_phone');
            formData.append('phone', phoneNumber);

            // Intentamos fetch normal. Si falla CORS, es difícil leer la respuesta "exists".
            // Google Apps Script debe devolver headers CORS o usamos un proxy. 
            // PERO, si el usuario ya usa doPost para registro, asumimos que funciona.
            // El problema típico de Apps Script es que para leer respuesta JSON se requiere redirect follow.

            const response = await fetch(GOOGLE_SCRIPT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: formData
            });

            if (response.ok) {
                const data = await response.json();
                if (data.exists) {
                    // Si existe y ESTÁ VERIFICADO, bloqueamos.
                    if (data.isVerified) {
                        setError('Este número ya está registrado. Por favor inicia sesión.');
                        setIsLoading(false);
                        return;
                    }
                    // Si existe pero NO está verificado, permitimos continuar (sobreescribirá datos).
                }
            } else {
                // Si falla la respuesta (ej. network), tal vez convenga dejar pasar o bloquear.
                // Por seguridad, dejaremos pasar a la verif de WhatsApp si no podemos comprobar la hoja, 
                // pero lo ideal es loguear error.
                console.warn("No se pudo verificar duplicado en Sheet (Network/CORS).");
            }

            // Si pasa ambas verificaciones:
            const token = `SEC-${Math.floor(100000 + Math.random() * 900000)}`;
            setActivationToken(token);

            // Send to Script IMMEDIATELY
            const params = new URLSearchParams();
            params.append('phone', phoneNumber);
            params.append('name', userName);
            params.append('password', password);
            params.append('security_code', token);

            await fetch(GOOGLE_SCRIPT_URL, {
                method: 'POST',
                body: params,
                mode: 'no-cors'
            });

            setStep('verification');

        } catch (err) {
            console.error("Error en validaciones:", err);
            setError('Error de conexión. Intenta nuevamente.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleOpenWhatsApp = async () => {
        // Data sent in handleSignupFormSubmit
        const message = `${activationToken}`;
        // Redirect via Worker
        const url = `${GOOGLE_SCRIPT_URL}/whatsapp?text=${encodeURIComponent(message)}`;
        window.open(url, '_blank');

        // Optional: auto-advance
        // setStep('pending');
    };

    const handleVerificationDone = () => {
        // Now this just advances UI, as data was sent in handleOpenWhatsApp
        switchMode('login');
    };

    // --- MANEJADORES: FORGOT PASSWORD ---
    const handleResetContinue = async () => {
        if (phoneNumber.length < 8) {
            setError('Ingresa un número válido de celular');
            return;
        }
        if (password.length < 4) {
            setError('La nueva contraseña debe tener al menos 4 caracteres');
            return;
        }
        setError('');

        setIsLoading(true);
        try {
            const securityCode = "SEC-" + Math.floor(100000 + Math.random() * 900000);
            setResetToken(securityCode);

            const formData = new URLSearchParams();
            formData.append('action', 'reset_password_request');
            formData.append('phone', phoneNumber);
            formData.append('new_password', password);
            formData.append('security_code', securityCode);

            // Send to Script IMMEDIATELY
            await fetch(GOOGLE_SCRIPT_URL, {
                method: 'POST',
                body: formData,
                mode: 'no-cors'
            });

            setStep('verification_reset');
        } catch (err) {
            console.error(err);
            setError('Error de conexión.');
        } finally {
            setIsLoading(false);
        }
    };

    // Combined Reset & WhatsApp
    const handleOpenWaReset = async () => {
        // Data sent in handleResetContinue
        // Open WhatsApp via Worker
        const message = `${resetToken}`;
        const url = `${GOOGLE_SCRIPT_URL}/whatsapp?text=${encodeURIComponent(message)}`;
        window.open(url, '_blank');

        setStep('pending_reset');
    };

    const handleResetConfirm = () => {
        switchMode('login');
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
                        {authMode === 'login' ? <User size={32} /> : authMode === 'signup' ? <UserPlus size={32} /> : <Lock size={32} />}
                    </div>
                    <h2 className="text-xl font-bold">
                        {authMode === 'login' && 'Iniciar Sesión'}
                        {authMode === 'signup' && step === 'form' && 'Crear Cuenta'}
                        {authMode === 'signup' && step === 'verification' && 'Verificación de Seguridad'}
                        {authMode === 'signup' && step === 'pending' && 'Solicitud Enviada'}
                        {authMode === 'forgot_password' && step === 'form' && 'Cambiar Contraseña'}
                        {authMode === 'forgot_password' && step === 'verification_reset' && 'Verificación de Seguridad'}
                        {authMode === 'forgot_password' && step === 'pending_reset' && 'Solicitud en Proceso'}
                    </h2>
                    <p className="text-xs text-white/70 mt-1">
                        {authMode === 'login' && 'Accede con tu celular y contraseña'}
                        {authMode === 'signup' && step === 'form' && 'Llena tus datos para comenzar'}
                        {authMode === 'signup' && step === 'verification' && 'Validación de número única'}
                        {authMode === 'signup' && step === 'pending' && 'Esperando activación'}
                        {authMode === 'forgot_password' && step === 'form' && 'Solicita una nueva contraseña'}
                        {authMode === 'forgot_password' && step === 'verification_reset' && 'Validación de identidad'}
                        {authMode === 'forgot_password' && step === 'pending_reset' && 'Verificando tu solicitud'}
                    </p>
                </div>

                <div className="p-6">
                    {/* Error Message */}
                    {error && (
                        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
                            {error}
                        </div>
                    )}

                    {/* --- VISTA: LOGIN --- */}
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
                                <div className="text-right">
                                    <button
                                        type="button"
                                        onClick={() => switchMode('forgot_password')}
                                        className="text-xs text-[#005a4e] font-medium hover:underline"
                                    >
                                        ¿Olvidaste tu contraseña?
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

                    {/* --- VISTA: OLVIDE CONTRASEÑA --- */}
                    {authMode === 'forgot_password' && (
                        <>
                            {step === 'form' && (
                                <div className="space-y-4 animate-in fade-in slide-in-from-right-4">
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-gray-600 ml-1">Tu Número de Celular</label>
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
                                        <label className="text-xs font-bold text-gray-600 ml-1">Nueva Contraseña</label>
                                        <div className="relative">
                                            <Lock className="absolute left-3 top-3 text-gray-400" size={18} />
                                            <input
                                                type={showPassword ? "text" : "password"}
                                                required
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                                placeholder="Ingresa la nueva contraseña"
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
                                        onClick={handleResetContinue}
                                        disabled={isLoading || phoneNumber.length < 8 || password.length < 4}
                                        className="w-full bg-[#005a4e] text-white py-3 rounded-lg font-bold hover:bg-[#004239] transition-colors flex items-center justify-center gap-2 shadow-lg disabled:opacity-70 disabled:cursor-not-allowed"
                                    >
                                        {isLoading ? (
                                            <>
                                                <span className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></span>
                                                Procesando...
                                            </>
                                        ) : (
                                            <>
                                                Continuar <ArrowLeft className="rotate-180" size={18} />
                                            </>
                                        )}
                                    </button>

                                    <div className="text-center mt-2">
                                        <button type="button" onClick={() => switchMode('login')} className="text-gray-500 text-sm hover:text-gray-800">Cancelar</button>
                                    </div>
                                </div>
                            )}

                            {step === 'verification_reset' && (
                                <div className="animate-in slide-in-from-right-4 space-y-5 text-center">
                                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 text-left">
                                        <div className="flex items-center gap-2 mb-2">
                                            <ShieldCheck className="text-blue-600" size={20} />
                                            <h3 className="font-bold text-blue-800 text-sm">Control de Seguridad</h3>
                                        </div>
                                        <p className="text-xs text-blue-700 leading-relaxed mb-2">
                                            Para verificar tu cuenta, debes enviar el Token de sesión por whatsapp al número de celular <span className="font-bold">+591 64633253</span>.
                                        </p>
                                        <p className="text-xs text-red-600 font-bold leading-relaxed mb-2">
                                            Importante: El número debe ser el que registraste:
                                        </p>
                                        <div className="bg-white px-3 py-2 rounded border border-blue-200 text-center">
                                            <span className="font-mono font-bold text-gray-800 text-lg">+591 {phoneNumber}</span>
                                        </div>
                                    </div>

                                    <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 text-left space-y-2">
                                        <p className="text-xs font-bold text-gray-500 uppercase">Tu Token de sesión:</p>
                                        <div className="font-mono text-center text-xl tracking-wider font-bold text-gray-700 border-b border-dashed border-gray-300 pb-2">
                                            {resetToken}
                                        </div>
                                        <p className="text-[10px] text-gray-400 text-center">Este código se incluirá automáticamente.</p>
                                    </div>

                                    <button
                                        onClick={handleOpenWaReset}
                                        className="w-full bg-[#25D366] hover:bg-[#128C7E] text-white py-3.5 rounded-lg font-bold transition-all shadow-lg flex items-center justify-center gap-2"
                                    >
                                        <MessageSquare size={20} />
                                        Solicitar vía WhatsApp
                                    </button>

                                    <div className="pt-2 border-t border-gray-100">
                                        <button
                                            onClick={handleResetConfirm}
                                            disabled={isLoading}
                                            className="w-full text-[#005a4e] font-bold text-sm hover:underline py-2 disabled:opacity-50"
                                        >
                                            {isLoading ? 'Verificando...' : 'Ya envié el mensaje, Ingresar'}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => setStep('form')}
                                            className="block w-full text-center text-xs text-gray-400 hover:text-gray-600 mt-2"
                                        >
                                            Cambiar de número
                                        </button>
                                    </div>
                                </div>
                            )}

                            {step === 'pending_reset' && (
                                <div className="animate-in slide-in-from-right-4 space-y-6 text-center py-4">
                                    <div className="mx-auto bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mb-2">
                                        <Clock size={32} className="text-blue-600" />
                                    </div>

                                    <div className="space-y-2">
                                        <h3 className="font-bold text-lg text-gray-800">Verificando Solicitud...</h3>
                                        <p className="text-sm text-gray-600 px-4">
                                            Una vez procesada tu solicitud manually, podrás ingresar con tu nueva contraseña.
                                        </p>
                                    </div>

                                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 text-sm text-gray-500">
                                        Puedes cerrar esta ventana y volver a intentar iniciar sesión más tarde.
                                    </div>

                                    <button
                                        onClick={() => switchMode('login')}
                                        className="w-full bg-[#005a4e] text-white py-3 rounded-lg font-bold hover:bg-[#004239] transition-colors"
                                    >
                                        Volver al Login
                                    </button>
                                </div>
                            )}
                        </>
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
                                                placeholder="Mínimo 6 caracteres"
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
                                        {isLoading ? (
                                            <>
                                                <span className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></span>
                                                Procesando...
                                            </>
                                        ) : (
                                            <>
                                                Continuar <ArrowLeft className="rotate-180" size={18} />
                                            </>
                                        )}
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
                                            Para verificar tu cuenta, debes enviar el Token de sesión por whatsapp al número de celular <span className="font-bold">+591 64633253</span>.
                                        </p>
                                        <p className="text-xs text-red-600 font-bold leading-relaxed mb-2">
                                            Importante: El número debe ser el que registraste:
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
                                        <p className="text-[10px] text-gray-400 text-center">Este código se incluirá automáticamente.</p>
                                    </div>

                                    <button
                                        onClick={handleOpenWhatsApp}
                                        className="w-full bg-[#25D366] hover:bg-[#128C7E] text-white py-3.5 rounded-lg font-bold transition-all shadow-lg flex items-center justify-center gap-2"
                                    >
                                        <MessageSquare size={20} />
                                        Verificar por WhatsApp
                                    </button>

                                    <div className="pt-2 border-t border-gray-100">
                                        <button
                                            onClick={handleVerificationDone}
                                            disabled={isLoading}
                                            className="w-full text-[#005a4e] font-bold text-sm hover:underline py-2"
                                        >
                                            {isLoading ? 'Creando cuenta...' : 'Ya envié el mensaje, Ingresar'}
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

                            {/* Paso 3: PENDING STATE */}
                            {step === 'pending' && (
                                <div className="animate-in slide-in-from-right-4 space-y-6 text-center py-6">
                                    <div className="mx-auto bg-green-100 w-20 h-20 rounded-full flex items-center justify-center mb-2">
                                        <CheckCircle size={40} className="text-green-600" />
                                    </div>

                                    <div className="space-y-2">
                                        <h3 className="font-bold text-xl text-gray-800">¡Solicitud Recibida!</h3>
                                        <p className="text-sm text-gray-600 px-4">
                                            Tus datos han sido enviados correctamente.
                                            <br /><br />
                                            Un administrador activará tu cuenta pronto. Te enviaremos una notificación cuando esté lista.
                                        </p>
                                    </div>

                                    <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-100 text-left mx-2">
                                        <div className="flex items-start gap-2">
                                            <Clock className="text-yellow-600 mt-0.5" size={16} />
                                            <div>
                                                <p className="text-xs font-bold text-yellow-800">Estado: Pendiente de Aprobación</p>
                                                <p className="text-[10px] text-yellow-700 mt-1">
                                                    Intenta iniciar sesión en unos minutos. Si tus credenciales son correctas, ingresarás automáticamente.
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <button
                                        onClick={onClose}
                                        className="w-full bg-gray-100 text-gray-700 py-3 rounded-lg font-bold hover:bg-gray-200 transition-colors"
                                    >
                                        Entendido, cerraré por ahora
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AuthModal;
