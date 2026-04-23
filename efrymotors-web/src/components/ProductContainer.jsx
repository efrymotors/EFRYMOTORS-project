import React from 'react';
import { ShoppingCart, Tag, Filter, Info } from 'lucide-react';
import { calculateFinalPrice } from '../data/mockData';

const ProductCard = ({ group, catalog, addToCart, brandName, inventory }) => {
    const [selectedVariant, setSelectedVariant] = React.useState(group.defaultVariant);

    // Derived state for the catalog item
    const productId = group.variants[selectedVariant];
    const product = catalog[productId];

    if (!product) return null; // Safety check

    const hasDiscount = product.discount > 0;
    const finalPrice = calculateFinalPrice(product.price, product.discount);
    const variants = Object.keys(group.variants);

    // Calculate Total Stock for this Product (across all stores)
    // Structure: inventory = { "STORE_NAME": { "PRODUCT_ID": STOCK, ... }, ... }
    const totalStock = React.useMemo(() => {
        if (!inventory) return 0;
        let sum = 0;
        Object.values(inventory).forEach(storeInv => {
            if (storeInv && storeInv[productId]) {
                sum += (parseInt(storeInv[productId]) || 0);
            }
        });
        return sum;
    }, [inventory, productId]);

    const isOutOfStock = totalStock <= 0;

    return (
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow flex flex-col h-full group">
            <div className="relative w-full aspect-square bg-white border-b border-gray-100 rounded-t-lg overflow-hidden p-4">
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
                <div className={`absolute top-2 left-2 text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wide z-10 ${group.brandId === 'universal' ? 'bg-yellow-400 text-black' : 'bg-black/80 text-white'
                    }`}>
                    {group.brandId === 'universal' ? 'Universal' : group.brandId}
                </div>
            </div>

            <div className="p-4 flex-1 flex flex-col">
                <div className="flex justify-between items-start mb-2">
                    <span className="font-mono text-xs font-bold text-[#005a4e] bg-[#e6f4f1] px-2 py-0.5 rounded">
                        SKU: {product.sku}
                    </span>
                </div>

                <h3 className="font-bold text-gray-800 text-lg leading-tight mb-2 group-hover:text-[#005a4e] transition-colors">
                    {group.name}
                </h3>

                <p className="text-xs text-gray-500 mb-2 line-clamp-3 h-12 overflow-hidden text-ellipsis">{product.desc}</p>

                {/* Variant Selector */}
                {variants.length > 1 && (
                    <div className="mb-3">
                        <label className="text-xs font-bold text-gray-700 block mb-1">Variante:</label>
                        <select
                            value={selectedVariant}
                            onChange={(e) => setSelectedVariant(e.target.value)}
                            className="w-full text-sm border border-gray-300 rounded p-1 bg-gray-50 focus:border-[#005a4e] outline-none"
                        >
                            {variants.map(v => (
                                <option key={v} value={v}>{v}</option>
                            ))}
                        </select>
                    </div>
                )}


                <div className="mt-auto pt-3 border-t border-gray-100 flex items-end justify-between">
                    <div>
                        {hasDiscount && (
                            <span className="block text-xs text-gray-400 line-through">
                                Bs {product.price.toFixed(2)}
                            </span>
                        )}
                        <div className="flex items-baseline gap-1">
                            <span className={`text-xl font-bold ${hasDiscount ? 'text-red-700' : 'text-gray-900'}`}>
                                Bs {finalPrice.toFixed(2)}
                            </span>
                        </div>
                    </div>
                    <button
                        onClick={() => !isOutOfStock && addToCart({
                            ...product,
                            finalPrice,
                            variantName: selectedVariant,
                            title: group.name,
                            model: group.brandId === 'universal' ? 'Universal' : brandName,
                            cilindrada: selectedVariant,
                            id: productId
                        })}
                        disabled={isOutOfStock}
                        className={`text-white text-sm font-bold px-4 py-2 rounded shadow-sm flex items-center gap-2 transition-all ${isOutOfStock
                            ? 'bg-gray-400 cursor-not-allowed'
                            : 'bg-[#005a4e] hover:bg-[#004239] hover:shadow-md active:scale-95'
                            }`}
                    >
                        {isOutOfStock ? (
                            <>
                                <Info size={14} />
                                Agotado
                            </>
                        ) : (
                            <>
                                <ShoppingCart size={14} />
                                Añadir
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

const ProductGridView = ({ products, catalog, addToCart, brandName, inventory }) => (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
        {products.map((group) => (
            <ProductCard key={group.name + group.model} group={group} catalog={catalog} addToCart={addToCart} brandName={brandName} inventory={inventory} />
        ))}
    </div>
);

const ProductContainer = ({ products, catalog, categoryName, addToCart, brandName, inventory }) => {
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
            <ProductGridView products={products} catalog={catalog} addToCart={addToCart} brandName={brandName} inventory={inventory} />
        </div>
    );
};

export default ProductContainer;
