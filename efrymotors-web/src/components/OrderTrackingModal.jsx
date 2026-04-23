import React, { useState, useEffect, useMemo } from 'react';
import { PackageSearch, X, Activity, AlertCircle, Clock, CheckCircle, ClipboardList, Calendar, ChevronRight, ArrowLeft, FileText, Eye, PackageCheck, ThumbsUp, XCircle } from 'lucide-react';
import { fetchOrder, fetchOrdersByUser, updateOrderStatus, subscribeToOrder } from '../services/dataService';

// --- COMPONENTE DE SEGUIMIENTO DE PEDIDOS ---
const OrderTrackingModal = ({ isOpen, onClose, user }) => {
    const [code, setCode] = useState('');
    const [status, setStatus] = useState(null); // 'idle', 'loading', 'pending', 'verified', 'not_found'
    const [orderData, setOrderData] = useState(null);
    const [showReceipt, setShowReceipt] = useState(false);

    // Mock removido, usamos estado real
    const [userOrders, setUserOrders] = useState([]);
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);

    // Cargar historial al abrir si hay usuario
    // Cargar historial al abrir si hay usuario y polled updates
    useEffect(() => {
        let intervalId;

        if (isOpen && user) {
            const loadOrders = (silent = false) => {
                if (!silent) setIsLoadingHistory(true);
                fetchOrdersByUser(user.uid)
                    .then(orders => {
                        setUserOrders(prevOrders => {
                            // Smart Merge: If we have 'delivered' locally, prefer it over 'verified' from server
                            // This handles latency between write and read
                            return orders.map(newOrder => {
                                const validStatus = newOrder.status;
                                const existing = prevOrders.find(o => o.id === newOrder.id);

                                if (existing && existing.status === 'delivered' && newOrder.status === 'verified') {
                                    return { ...newOrder, status: 'delivered' };
                                }
                                return newOrder;
                            });
                        });
                    })
                    .catch(err => console.error(err))
                    .finally(() => {
                        if (!silent) setIsLoadingHistory(false);
                    });
            };

            // Initial load
            loadOrders();

            // Poll every 4 seconds
            intervalId = setInterval(() => {
                loadOrders(true);
            }, 4000);

        } else {
            setUserOrders([]);
        }

        return () => {
            if (intervalId) clearInterval(intervalId);
        };
    }, [isOpen, user]);

    // Reiniciar al abrir
    useEffect(() => {
        if (isOpen) {
            setCode('');
            setStatus('idle');
            setOrderData(null);
            setShowReceipt(false);
        }
    }, [isOpen]);

    const handleTrack = async (e) => {
        e.preventDefault();
        if (!code.trim()) return;

        setStatus('loading');

        try {
            const cleanCode = code.trim().toUpperCase();
            const data = await fetchOrder(cleanCode);

            if (data) {
                // Map DB status to UI status
                let uiStatus = 'pending';
                if (data.status === 'verified') uiStatus = 'verified';
                if (data.status === 'delivered') uiStatus = 'delivered';

                setStatus(uiStatus);
                setOrderData(data);
            } else {
                setStatus('not_found');
            }
        } catch (error) {
            console.error("Tracking error:", error);
            setStatus('not_found');
        }
    };

    const handleSelectHistoryOrder = (order) => {
        setCode(order.id);
        setStatus('loading');
        // Removed setTimeout to prevent race conditions and flashing
        // Map DB status to UI status
        let uiStatus = 'pending';
        if (order.status === 'verified') uiStatus = 'verified';
        if (order.status === 'delivered') uiStatus = 'delivered';
        if (order.status === 'rejected') uiStatus = 'rejected';

        setStatus(uiStatus);
        setOrderData(order);
    };

    // Subscripción a cambios en tiempo real (Telegram Auth updates)
    useEffect(() => {
        if (!orderData || !orderData.id) return;

        const unsubscribe = subscribeToOrder(orderData.id, (newData) => {
            if (!newData) return; // Order deleted or null

            // If we received just a status update { status: '...' } or full object
            const newStatus = newData.status || (newData.path === "/status" ? newData.data : null);

            if (newStatus) {
                // Update Local Data
                // Guard: If we are already 'delivered', do not revert to 'verified' (fixes flickering/stale data)
                setOrderData(prev => {
                    if (prev.status === 'delivered' && newStatus === 'verified') return prev;
                    return { ...prev, status: newStatus };
                });

                // Update UI Status (Guard logic applied here too)
                if (status === 'delivered' && newStatus === 'verified') {
                    // Do nothing, stay delivered
                } else {
                    let uiStatus = 'pending';
                    if (newStatus === 'verified') uiStatus = 'verified';
                    if (newStatus === 'delivered') uiStatus = 'delivered';
                    if (newStatus === 'rejected') uiStatus = 'rejected';
                    setStatus(uiStatus);
                }

                // Update List in Background
                setUserOrders(prevOrders =>
                    prevOrders.map(o => o.id === orderData.id ? { ...o, status: newStatus } : o)
                );
            }
        });

        return () => {
            unsubscribe();
        };
    }, [orderData?.id]); // Re-subscribe only if ID changes

    const handleConfirmReceipt = async () => {
        if (!orderData) return;

        // Confirmation dialog (simple browser confirm for now, or just direct action)
        if (!window.confirm('¿Confirmas que has recibido tu pedido correctamente?')) return;

        setStatus('loading');
        try {
            await updateOrderStatus(orderData.id, 'delivered');
            setStatus('delivered');
            // Update orderData status locally as well
            setOrderData(prev => ({ ...prev, status: 'delivered' }));

            // Update List Immediately so "Back to List" shows correct status
            setUserOrders(prevOrders =>
                prevOrders.map(o => o.id === orderData.id ? { ...o, status: 'delivered' } : o)
            );
        } catch (error) {
            console.error("Error confirming receipt:", error);
            // Revert state if error (though we set loading, so maybe just reload or show verification again)
            setStatus('verified');
            alert('Hubo un error al actualizar el estado. Por favor intenta de nuevo.');
        }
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

                    {/* DETALLE DEL PEDIDO (VERIFICADO, PENDIENTE, ENTREGADO O RECHAZADO) */}
                    {(status === 'verified' || status === 'pending' || status === 'delivered' || status === 'rejected') && orderData && (
                        <div className="animate-in slide-in-from-bottom-4">
                            {/* Cabecera del Ticket */}
                            <div className="w-full bg-white shadow-lg rounded-lg overflow-hidden border border-gray-200 relative mb-4">
                                <div className={`
                                    p-4 text-center text-white
                                    ${status === 'delivered' ? 'bg-[#005a4e]' : status === 'verified' ? 'bg-blue-600' : status === 'rejected' ? 'bg-red-600' : 'bg-yellow-500'}
                                `}>
                                    {status === 'delivered' && <PackageCheck size={40} className="mx-auto mb-2" />}
                                    {status === 'verified' && <CheckCircle size={40} className="mx-auto mb-2" />}
                                    {status === 'rejected' && <XCircle size={40} className="mx-auto mb-2" />}
                                    {status === 'pending' && <Clock size={40} className="mx-auto mb-2" />}

                                    <h2 className="font-bold text-lg uppercase tracking-wider">
                                        {status === 'delivered' && 'Pedido Entregado'}
                                        {status === 'verified' && 'Pago Verificado'}
                                        {status === 'rejected' && 'Pago Rechazado'}
                                        {status === 'pending' && 'Pago Pendiente'}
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
                                                    <span className="text-gray-800 font-medium">Bs{(item.finalPrice * item.quantity).toFixed(2)}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="flex justify-between items-center pt-2 border-t border-dashed border-gray-300">
                                        <span className="font-bold text-gray-800">TOTAL</span>
                                        <span className="font-bold text-xl text-[#005a4e]">Bs{orderData.total.toFixed(2)}</span>
                                    </div>

                                    {/* BOTÓN VER COMPROBANTE */}
                                    {(orderData.receipt_url || orderData.receipt_base64) && (
                                        <div className="mt-4 pt-4 border-t border-gray-100 flex justify-center">
                                            <button
                                                onClick={() => setShowReceipt(true)}
                                                className="flex items-center gap-2 text-sm text-[#005a4e] font-bold border border-[#005a4e] px-4 py-2 rounded-lg hover:bg-[#e6f4f1] transition-colors w-full justify-center"
                                            >
                                                <Eye size={16} />
                                                Ver Comprobante Adjunto
                                            </button>
                                        </div>
                                    )}

                                    {/* BOTON CONFIRMAR RECIBIDO (Solo si está verificado) */}
                                    {status === 'verified' && (
                                        <div className="mt-4 pt-4 border-t border-gray-100 flex justify-center animate-in zoom-in">
                                            <button
                                                onClick={handleConfirmReceipt}
                                                className="w-full bg-[#005a4e] text-white font-bold py-3 rounded-lg shadow-lg hover:bg-[#004239] transition-all flex items-center justify-center gap-2 active:scale-95"
                                            >
                                                <ThumbsUp size={20} />
                                                Confirmar que recibí mi pedido
                                            </button>
                                        </div>
                                    )}

                                    {/* MENSAJE DE PEDIDO ENTREGADO */}
                                    {status === 'delivered' && (
                                        <div className="mt-4 pt-4 border-t border-gray-100 text-center animate-in zoom-in">
                                            <div className="bg-green-50 text-[#005a4e] p-3 rounded-lg border border-green-200">
                                                <p className="font-bold flex items-center justify-center gap-2">
                                                    <PackageCheck size={20} />
                                                    ¡Pedido Completado!
                                                </p>
                                                <p className="text-xs mt-1">Gracias por confirmar la recepción.</p>
                                            </div>
                                        </div>
                                    )}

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

                            {/* Loading State History */}
                            {isLoadingHistory && (
                                <div className="py-4 text-center">
                                    <span className="animate-spin inline-block w-4 h-4 border-2 border-[#005a4e] border-t-transparent rounded-full"></span>
                                </div>
                            )}

                            {/* Empty State History */}
                            {!isLoadingHistory && userOrders.length === 0 && (
                                <div className="text-center py-6 bg-gray-50 rounded border border-gray-100">
                                    <p className="text-xs text-gray-500">No tienes pedidos registrados aún.</p>
                                </div>
                            )}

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
                                                {order.status === 'delivered' && <span className="text-[10px] bg-[#e6f4f1] text-[#005a4e] px-1.5 py-0.5 rounded-full font-bold">Entregado</span>}
                                                {order.status === 'verified' && <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full font-bold">Verificado</span>}
                                                {order.status === 'rejected' && <span className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded-full font-bold">Rechazado</span>}
                                                {order.status === 'pending' && <span className="text-[10px] bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded-full font-bold">Pendiente</span>}
                                            </div>
                                            <div className="text-xs text-gray-500 mt-1 flex gap-2">
                                                <span className="flex items-center gap-1"><Calendar size={10} /> {order.date}</span>
                                                <span>•</span>
                                                <span>Bs{order.total.toFixed(2)}</span>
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

            {/* MODAL VER COMPROBANTE - OVERLAY */}
            {showReceipt && (orderData.receipt_url || orderData.receipt_base64) && (
                <div className="absolute inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 animate-in fade-in">
                    <div className="relative bg-white rounded-lg p-2 max-w-full max-h-full overflow-auto shadow-2xl">
                        <button
                            onClick={() => setShowReceipt(false)}
                            className="absolute top-2 right-2 bg-black/50 text-white p-1 rounded-full hover:bg-black/70 z-10"
                        >
                            <X size={20} />
                        </button>
                        <img
                            src={orderData.receipt_url || orderData.receipt_base64}
                            alt="Comprobante"
                            className="max-h-[80vh] max-w-full object-contain rounded"
                        />
                        <div className="mt-2 text-center">
                            <a
                                href={orderData.receipt_url || orderData.receipt_base64}
                                download={orderData.receipt_url ? undefined : `Comprobante-${orderData.id}.png`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-bold text-[#005a4e] hover:underline"
                            >
                                {orderData.receipt_url ? "Abrir Original en Nueva Pestaña" : "Descargar Original"}
                            </a>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default OrderTrackingModal;
