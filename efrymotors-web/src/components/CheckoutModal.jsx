import React, { useState, useEffect } from 'react';
import {
    CreditCard, Truck, X, QrCode, Landmark, Download, Copy, Check, FileText, Upload,
    Clock, Store, MapPin, Info, CheckCircle, Calendar,
    ShoppingBag, Printer, ChevronRight, User, Phone
} from 'lucide-react';
import { STORES, BANK_DETAILS } from '../data/mockData';
import { sendPaymentNotification } from '../services/telegramService';
import { saveOrder, fetchStores, fetchInventory, updateInventory } from '../services/dataService';
import { uploadImageToImgbb } from '../services/imgbbService';

const CheckoutModal = ({ isOpen, onClose, total, cart, onConfirmPayment, qrUrl, user }) => {
    const [step, setStep] = useState('delivery'); // 'delivery', 'payment', 'receipt'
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
    const [stores, setStores] = useState([]);
    const [inventory, setInventory] = useState({});

    // Fetch Stores and Inventory
    useEffect(() => {
        const loadData = async () => {
            const [storesData, inventoryData] = await Promise.all([
                fetchStores(),
                fetchInventory()
            ]);

            // Filtrar solo tiendas activas
            const activeStores = storesData.filter(store => store.status === 'ACTIVO');
            setStores(activeStores);
            setInventory(inventoryData || {});

            // Si no hay tiendas, cambiar a delivery por defecto
            if (activeStores.length === 0) {
                setDeliveryType('delivery');
            } else {
                setDeliveryType('pickup');
            }
        };
        loadData();
    }, []);

    const checkStoreAvailability = (storeId) => {
        if (!inventory || !inventory[storeId]) return { status: 'out_of_stock', details: 'Inventario no disponible' };

        const storeInventory = inventory[storeId];

        for (const item of cart) {
            const stock = parseInt(storeInventory[item.id] || 0);

            if (stock <= 0) {
                return {
                    status: 'out_of_stock',
                    details: 'Agotado'
                };
            }

            if (stock < item.quantity) {
                return {
                    status: 'insufficient',
                    details: `Insuficiente (Cantidad disponible: ${stock})`
                };
            }
        }

        return { status: 'ok' };
    };

    // States Authorization
    const [base64Receipt, setBase64Receipt] = useState(null);

    // Reset state when modal opens
    useEffect(() => {
        if (isOpen) {
            setStep('delivery');
            setFile(null);
            setBase64Receipt(null);
            setIsSubmitting(false);
            setPaymentMethod('qr');
            setCopiedField(null);
            setPaymentMethod('qr');
            setCopiedField(null);
            // setDeliveryType('pickup'); // Handled by loadData
            setDeliveryAddress('');
            setDeliveryAddress('');
            setSelectedStore(null);
            setOrderCode('');
        }
    }, [isOpen, user]);

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            const selectedFile = e.target.files[0];
            setFile(selectedFile);

            // Convert to Base64
            const reader = new FileReader();
            reader.onloadend = () => {
                setBase64Receipt(reader.result);
            };
            reader.readAsDataURL(selectedFile);
        }
    };

    const handleCopy = (text, fieldId) => {
        navigator.clipboard.writeText(text);
        setCopiedField(fieldId);
        setTimeout(() => setCopiedField(null), 2000);
    };

    const handleDownloadQr = async () => {
        const url = qrUrl || 'https://placehold.co/200x200/000000/ffffff?text=QR+PAGO';
        try {
            const response = await fetch(url);
            const blob = await response.blob();
            const blobUrl = URL.createObjectURL(blob);

            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = 'QR_Gutierrez_Motors.png';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(blobUrl);
        } catch (error) {
            console.error("Error downloading QR:", error);
            // Fallback for same-origin or if fetch fails (though fetch likely fails for CORS if not configured)
            // But usually Cloudinary allows CORS. If not, this fallback behaves like the original.
            const link = document.createElement('a');
            link.href = url;
            link.download = 'QR_Gutierrez_Motors.png';
            link.target = '_blank';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    // Paso 2 (Ahora Paso 1) -> Paso 2 (Pago)
    const handleDeliverySubmit = async () => {
        if (deliveryType === 'delivery' && !deliveryAddress.trim()) {
            alert("Por favor ingresa la dirección de entrega.");
            return;
        }
        if (deliveryType === 'pickup' && !selectedStore) {
            alert("Por favor selecciona una tienda.");
            return;
        }

        // Move to payment step
        setStep('payment');
    };



    // ... (existing imports)

    // Paso 1 (Ahora Paso 2) -> Finalizar
    const handlePaymentSubmit = async () => {
        if (!file) {
            alert("Por favor, sube el comprobante de pago.");
            return;
        }
        setIsSubmitting(true);

        try {
            // Upload receipt to ImgBB
            let receiptUrl = null;
            try {
                receiptUrl = await uploadImageToImgbb(file);
            } catch (uploadError) {
                console.error("Error uploading receipt:", uploadError);
                // Fallback to base64 if upload fails? Or block?
                // For now, let's alert and fallback to base64 or stop.
                // Decaiding to stop and alert user to ensure URL usage as requested.
                alert("Error al subir el comprobante. Por favor intenta de nuevo.");
                setIsSubmitting(false);
                return;
            }

            // Generar Código y Fecha
            const prefix = deliveryType === 'pickup' ? 'REC' : 'ENV';
            const activeStoreId = deliveryType === 'pickup' ? selectedStore : (selectedStore || null);

            const randomCode = `${prefix}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
            const date = new Date().toLocaleString('es-BO', {
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit'
            });

            const orderData = {
                id: randomCode,
                date: date,
                timestamp: new Date().toISOString(),
                total: total,
                status: 'pending', // pending verification
                deliveryType: deliveryType,
                deliveryDetails: deliveryType === 'pickup'
                    ? { storeId: selectedStore }
                    : { address: deliveryAddress, storeId: selectedStore || null },
                items: cart.length, // Flutter uses itemsCount in model, but sent as 'items' in JSON? Let's check model.fromJson: itemsCount: json['items']
                cart: cart.map(item => ({
                    id: item.id,
                    name: item.name || item.desc, // Fallback if name is empty
                    desc: (item.price - item.finalPrice).toFixed(2), // Discount
                    sku: item.sku,
                    price: item.price,
                    finalPrice: item.finalPrice,
                    quantity: item.quantity
                })),
                receipt_url: receiptUrl,
                // receipt_base64: base64Receipt, // REMOVED
                userId: user ? user.uid : null,
            };

            // Deduct inventory if store is selected
            if (activeStoreId) {
                await updateInventory(activeStoreId, cart, 'deduct');
            }

            console.log("[CheckoutModal] Submitting Order Data:", orderData);

            await saveOrder(randomCode, orderData);

            // Send Telegram Notification with Order ID and Receipt URL
            // We now pass full orderData because the Worker's /createOrder endpoint overwrites the DB.
            if (receiptUrl) {
                // Ensure orderData has the receiptUrl
                const notificationData = { ...orderData, receipt_url: receiptUrl };

                try {
                    await sendPaymentNotification(randomCode, notificationData);
                } catch (err) {
                    console.error("BG Notification Error:", err);
                }
            }

            setOrderCode(randomCode);
            setOrderDate(date);
            setStep('receipt');
        } catch (error) {
            alert("Hubo un error al procesar tu pedido. Por favor intenta de nuevo.");
            console.error(error);
        } finally {
            setIsSubmitting(false);
        }
    };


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

                {/* --- PASO 1: ENTREGA (ANTES PASO 2) --- */}
                {step === 'delivery' && (
                    <div className="p-6 overflow-y-auto flex-1 animate-in slide-in-from-right-8 duration-300">

                        <div className="space-y-3 animate-in fade-in mb-6">
                            <p className="text-sm font-bold text-gray-700">Escoge la sucursal más cercana a ti:</p>
                            {stores.map(store => {
                                const availability = checkStoreAvailability(store.id);
                                const isAvailable = availability.status === 'ok';

                                return (
                                    <div
                                        key={store.id}
                                        onClick={() => isAvailable && setSelectedStore(store.id)}
                                        className={`border rounded-lg p-3 flex items-start gap-3 transition-all relative ${!isAvailable
                                            ? 'border-gray-200 bg-gray-50 opacity-60 cursor-not-allowed grayscale-[0.5]'
                                            : selectedStore === store.id
                                                ? 'border-[#005a4e] bg-gray-50 ring-1 ring-[#005a4e] cursor-pointer'
                                                : 'border-gray-200 cursor-pointer hover:border-gray-300'
                                            }`}
                                    >
                                        <div className={`p-2 rounded-full shrink-0 ${selectedStore === store.id ? 'bg-[#005a4e] text-white' : 'bg-gray-100 text-gray-400'}`}>
                                            <MapPin size={16} />
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex justify-between items-start">
                                                <p className="font-bold text-gray-800 text-sm">{store.name}</p>
                                                {!isAvailable && (
                                                    <span className="text-[10px] font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded border border-red-100">
                                                        {availability.status === 'insufficient' ? 'Insuficiente' : 'Agotado'}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-gray-500">{store.address}</p>
                                            {store.responsible && <p className="text-[10px] text-gray-400">Atención: {store.responsible}</p>}

                                            {!isAvailable && availability.details && (
                                                <p className="text-[10px] text-red-500 mt-1 font-medium">
                                                    {availability.details}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>



                        <label className="block text-sm font-bold text-gray-700 mb-3">Elige modalidad de entrega:</label>

                        <div className="grid grid-cols-2 gap-4 mb-6">
                            <button
                                onClick={() => setDeliveryType('pickup')}
                                disabled={stores.length === 0}
                                className={`flex flex-col items-center p-4 border rounded-lg transition-all ${stores.length === 0
                                    ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed opacity-60'
                                    : deliveryType === 'pickup'
                                        ? 'border-[#005a4e] bg-[#e6f4f1] text-[#005a4e] ring-2 ring-[#005a4e] ring-offset-2'
                                        : 'border-gray-200 hover:border-gray-300 text-gray-600'
                                    }`}
                            >
                                <Store size={28} className="mb-2" />
                                <span className="font-bold text-sm">Recojo</span>
                                <span className="text-[10px] text-gray-500">
                                    {stores.length === 0 ? "No disponible" : "Gratis"}
                                </span>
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
                            <button onClick={onClose} className="px-4 py-2 text-gray-500 font-bold text-sm hover:underline">Cancelar</button>
                            <button
                                onClick={handleDeliverySubmit}
                                className="flex-1 py-3 px-4 bg-[#005a4e] text-white rounded-lg font-bold hover:bg-[#004239] transition-all flex items-center justify-center gap-2 shadow-lg"
                            >
                                Continuar al Pago <ChevronRight size={18} />
                            </button>
                        </div>
                    </div>
                )}

                {/* --- PASO 2: PAGO (ANTES PASO 1) --- */}
                {step === 'payment' && (
                    <div className="p-6 overflow-y-auto flex-1">
                        <div className="mb-6 text-center">
                            <p className="text-gray-500 text-sm mb-1">Total a Pagar</p>
                            <p className="text-3xl font-bold text-[#005a4e]">Bs{total.toFixed(2)}</p>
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
                                            src={qrUrl || "https://placehold.co/200x200/000000/ffffff?text=QR+PAGO"}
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
                                        {BANK_DETAILS.map((detail) => (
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
                            <button onClick={() => setStep('delivery')} className="flex-1 py-3 px-4 border border-gray-300 rounded-lg text-gray-700 font-bold hover:bg-gray-50">Atrás</button>
                            <button
                                onClick={handlePaymentSubmit}
                                disabled={!file || isSubmitting}
                                className="flex-1 py-3 px-4 bg-[#005a4e] text-white rounded-lg font-bold hover:bg-[#004239] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {isSubmitting ? <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></span> : "Finalizar Pedido"}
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
                                        <span className="text-gray-500 flex items-center gap-1"><User size={14} /> Cliente:</span>
                                        <span className="font-bold text-gray-800 text-right">{user?.name || 'Invitado'}</span>
                                    </div>
                                    {user?.phoneNumber && (
                                        <div className="flex justify-between">
                                            <span className="text-gray-500 flex items-center gap-1"><Phone size={14} /> Celular:</span>
                                            <span className="font-bold text-gray-800">{user.phoneNumber}</span>
                                        </div>
                                    )}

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
                                                    <span className="font-medium text-gray-800 shrink-0 pt-0.5">Bs{(item.finalPrice * item.quantity).toFixed(2)}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="border-t border-dashed border-gray-200 my-2 pt-2 flex justify-between text-base">
                                        <span className="font-bold text-gray-800">TOTAL PAGADO</span>
                                        <span className="font-bold text-[#005a4e]">Bs{total.toFixed(2)}</span>
                                    </div>
                                </div>

                                {/* ESTADO */}
                                <div className="mt-6 bg-yellow-50 border border-yellow-100 p-3 rounded text-center">
                                    <p className="text-xs text-yellow-800 font-bold flex items-center justify-center gap-1">
                                        <Clock size={12} /> Verificando pago. Consulte el estado en Rastreo de Pedido.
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
        </div >
    );
};

export default CheckoutModal;
