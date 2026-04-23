import React from 'react';
import { Wrench, PackageSearch, ShoppingCart, User, LogOut, Smartphone } from 'lucide-react';

// Retrieve the Android App URL from the environment variable (DEPRECATED: Now in config.download_url)
// const ANDROID_APP_URL = import.meta.env.VITE_ANDROID_APP_URL || '#';

const Header = ({ cartCount, onOpenCart, onOpenTracking, user, onOpenAuth, onLogout, config }) => (
    <header className="bg-[#005a4e] text-white shadow-md sticky top-0 z-50">
        <div className="max-w-[1600px] mx-auto px-4 py-3">
            <div className="flex items-center justify-between gap-4">
                {/* Logo Area */}
                <div className="flex items-center gap-2 min-w-fit select-none">
                    <div className="bg-yellow-400 p-1 rounded-sm text-black font-bold border-2 border-white">
                        <Wrench size={20} />
                    </div>
                    <div className="leading-tight hidden sm:block">
                        <h1 className="font-bold text-lg tracking-tight">EFRYMOTORS</h1>
                        <p className="text-[10px] text-yellow-300 tracking-wider uppercase">Repuestos por Modelo</p>
                    </div>
                </div>

                {/* Links & Cart */}
                <div className="flex items-center gap-4 text-sm font-medium">
                    {/* Botón Descargar App */}
                    <a
                        href={config.download_url || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 cursor-pointer hover:text-yellow-300 transition-colors bg-white/10 px-3 py-1.5 rounded-full"
                        title="Descargar App Android"
                    >
                        <Smartphone size={18} />
                        <span className="hidden sm:inline">Descargar App</span>
                    </a>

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
                                <span className="font-bold">{user.name.split(' ')[0]}</span>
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

export default Header;
