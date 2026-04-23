import React from 'react';
import { ShoppingCart, X, Trash2, Minus, Plus, ChevronRight } from 'lucide-react';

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
                                <div className="w-16 h-16 bg-gray-100 rounded overflow-hidden shrink-0 relative">
                                    <img src={item.image} alt={item.title || item.desc} className="w-full h-full object-cover mix-blend-multiply" />
                                    {item.model && (
                                        <div className="absolute bottom-0 left-0 w-full bg-black/70 text-white text-[8px] text-center p-0.5 truncate">
                                            {item.model}
                                        </div>
                                    )}
                                </div>
                                <div className="flex-1 min-w-0 flex flex-col justify-between">
                                    <div className="flex justify-between items-start">
                                        <h4 className="font-bold text-gray-800 text-sm truncate pr-2" title={item.title || item.desc}>
                                            {item.title || item.desc}
                                        </h4>
                                        <button
                                            onClick={() => removeFromCart(item.id)}
                                            className="text-gray-400 hover:text-red-500 transition-colors p-1"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                    <div className="flex flex-col gap-0.5 mt-1">
                                        <p className="text-xs text-gray-600 font-medium">ID: {item.id}</p>
                                        <p className="text-xs text-gray-500">Cilindrada: {item.cilindrada || 'N/A'}</p>
                                    </div>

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
                                                <span className="font-bold text-[#005a4e]">Bs{(item.finalPrice * item.quantity).toFixed(2)}</span>
                                            </div>
                                            {item.discount > 0 && (
                                                <span className="text-[10px] text-red-500">
                                                    (Unit: Bs{item.finalPrice.toFixed(2)})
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
                        <span>Bs{total.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center mb-6 text-xl font-bold text-[#005a4e]">
                        <span>Total a Pagar</span>
                        <span>Bs{total.toFixed(2)}</span>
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

export default CartDrawer;
