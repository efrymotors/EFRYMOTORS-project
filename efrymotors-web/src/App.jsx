import React, { useState, useMemo, useEffect } from 'react';
import { Menu, ArrowLeft, ChevronRight, CheckCircle, X } from 'lucide-react';
import Header from './components/Header';
import BrandGrid from './components/BrandGrid';
import Sidebar from './components/Sidebar';
import VisualCategoryGrid from './components/VisualCategoryGrid';
import ProductContainer from './components/ProductContainer';
import CartDrawer from './components/CartDrawer';
import CheckoutModal from './components/CheckoutModal';
import OrderTrackingModal from './components/OrderTrackingModal';
import AuthModal from './components/AuthModal';
import { PRODUCTS, SYSTEMS } from './data/mockData'; // Keep SYSTEMS for now as fallback/structure
import { fetchModels, fetchCategories, fetchGroups, fetchCatalog, fetchConfig, fetchAppConfig, fetchInventory, fetchUserProfile } from './services/dataService';
import { observeAuthState, logoutUser } from './services/authService';

export default function App() {
    // State
    const [models, setModels] = useState([]);
    const [categories, setCategories] = useState({}); // Keep raw categories for reference
    const [groups, setGroups] = useState([]);
    const [catalog, setCatalog] = useState({});
    const [config, setConfig] = useState({}); // New state for config
    const [inventory, setInventory] = useState({}); // New state for inventory

    const [systems, setSystems] = useState(SYSTEMS);
    const [selectedBrand, setSelectedBrand] = useState(null); // This is the Selected Model Object
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [selectedSubCategory, setSelectedSubCategory] = useState(null);
    const [cart, setCart] = useState([]);
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
    const [isTrackingOpen, setIsTrackingOpen] = useState(false);
    const [isAuthOpen, setIsAuthOpen] = useState(false);
    const [user, setUser] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [showAddedToast, setShowAddedToast] = useState(false);

    // Fetch All Data on Mount
    useEffect(() => {
        const loadData = async () => {
            const [modelsData, categoriesData, groupsData, catalogData, configData, appConfigData, inventoryData] = await Promise.all([
                fetchModels(),
                fetchCategories(),
                fetchGroups(),
                fetchCatalog(),
                fetchConfig(),
                fetchAppConfig(),
                fetchInventory()
            ]);

            setModels(modelsData);
            setCategories(categoriesData);
            setGroups(groupsData);
            setCatalog(catalogData);
            setConfig({ ...configData, ...appConfigData });
            setInventory(inventoryData);

            // Merge dynamic subcategories into static systems
            if (categoriesData) {
                setSystems(prevSystems => {
                    return prevSystems.map(sys => {
                        const dynamicSubs = categoriesData[sys.name] || [];
                        return {
                            ...sys,
                            subcategories: dynamicSubs.map(subName => ({
                                id: subName.toLowerCase().replace(/\s+/g, '-'),
                                name: subName
                            }))
                        };
                    });
                });
            }
        };
        loadData();
    }, []);

    // Handlers
    const handleBrandSelect = (model) => {
        setSelectedBrand(model); // We select a specific Model now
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

    // Add to Cart (UPDATED for dynamic product)
    const addToCart = (product) => {
        if (!user) {
            setIsAuthOpen(true);
            return;
        }

        setCart(prevCart => {
            // Cart items should be unique by ID + Variant? 
            // In simplified logic, catalog ID is unique.
            // product here is likely enriched with quantity.
            const existingItemIndex = prevCart.findIndex(item => item.id === product.id);

            if (existingItemIndex > -1) {
                const newCart = [...prevCart];
                newCart[existingItemIndex] = {
                    ...newCart[existingItemIndex],
                    quantity: newCart[existingItemIndex].quantity + 1
                };
                return newCart;
            } else {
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

    // Checkout Handlers
    const handleCheckoutStart = () => {
        if (!user) {
            setIsAuthOpen(true);
            return;
        }
        setIsCartOpen(false); // Cerramos el carrito
        setIsCheckoutOpen(true); // Abrimos el modal de pago
    };

    const handleConfirmPayment = () => {
        setIsCheckoutOpen(false);
        setCart([]); // Limpiamos el carrito
    };

    // Auth Handlers
    // Auth Handlers
    // NOTE: handleLogin is now effectively handled by the observer, but we keep the prop for AuthModal callbacks if needed
    // In reality, AuthModal will just call the service, and the observer will update the state.
    // So handleLogin here might just be to close the modal? 
    // Let's keep it simple: AuthModal calls service -> Observer updates user -> Modal closes (or we close it manually).

    const handleLogin = (userData) => {
        if (userData) {
            setUser(userData);
        }
        setIsAuthOpen(false);
    };

    const handleLogout = async () => {
        try {
            await logoutUser();
            setUser(null);
        } catch (error) {
            console.error("Error logging out", error);
        }
    };

    // Firebase Auth Observer
    useEffect(() => {
        const unsubscribe = observeAuthState(async (currentUser) => {
            if (currentUser) {
                // 1. Fetch Authoritative Profile from DB
                let dbProfile = null;
                try {
                    dbProfile = await fetchUserProfile(currentUser.uid);
                    console.log("Fetched User Profile:", dbProfile);
                } catch (e) {
                    console.error("Failed to fetch user profile", e);
                }

                setUser(prevUser => {
                    const fallbackName = currentUser.email ? currentUser.email.split('@')[0] : 'Usuario';
                    const phoneFromEmail = currentUser.email && currentUser.email.endsWith('@efrymotors.com') ? currentUser.email.split('@')[0] : '';

                    // DB Profile takes precedence
                    const dbName = dbProfile ? dbProfile.name : null;
                    const dbPhone = dbProfile ? dbProfile.phone : null;
                    const dbRole = dbProfile ? dbProfile.role : null;

                    // Priority: DB Name -> Firebase Name -> Previous Local Name -> Phone (Fallback)
                    const finalName = dbName || currentUser.displayName || (prevUser && prevUser.name !== fallbackName ? prevUser.name : fallbackName);

                    // Priority: DB Phone -> Firebase Phone -> Extracted from Email -> Empty
                    const finalPhone = dbPhone || currentUser.phoneNumber || phoneFromEmail;

                    // Priority: DB Role -> Previous Local Role -> Default
                    const finalRole = dbRole || (prevUser ? prevUser.role : null);

                    console.log("Setting User State with Phone:", finalPhone);

                    return {
                        name: finalName,
                        email: currentUser.email,
                        phoneNumber: finalPhone,
                        uid: currentUser.uid,
                        role: finalRole // Preserve role if exists locally or fetched elsewhere
                    };
                });
            } else {
                setUser(null);
            }
        });

        return () => unsubscribe();
    }, []);

    // Calculamos el número total de items (suma de cantidades)
    const totalCartItems = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);
    const totalCartPrice = useMemo(() => cart.reduce((acc, item) => acc + (item.finalPrice * item.quantity), 0), [cart]); // price is logic dependent

    // Filtering Logic
    const currentCategoryName = useMemo(() => {
        const sys = systems.find(s => s.id === selectedCategory);
        return sys ? sys.name : '';
    }, [selectedCategory, systems]);

    const currentSubName = useMemo(() => {
        if (!selectedCategory || !selectedSubCategory) return '';
        const sys = systems.find(s => s.id === selectedCategory);
        const sub = sys?.subcategories.find(s => s.id === selectedSubCategory);
        return sub ? sub.name : '';
    }, [selectedCategory, selectedSubCategory, systems]);

    const displayedGroups = useMemo(() => {
        if (!selectedCategory || !selectedBrand || !groups.length) return [];

        // Filter groups
        // 1. Match Category & Subcategory Name
        // 2. Match Model ID (selectedBrand.id) OR Universal?

        return groups.filter(g => {
            const matchCat = g.category === currentCategoryName;
            const matchSub = !selectedSubCategory || g.subcategory === currentSubName;
            // Strict model match favored for simplicity + universal fallback if needed (though groups are likely specific)
            // If the user selects a specific model, we show parts for THAT model.
            // Universal parts should ideally be associated with "Universal" model or check if group.brandId === 'universal'?
            // sheet-to-firebase creates groups for EACH compatible entry. So even universal parts 
            // might have been expanded to specific models if the sheet said so, OR they exist as 'Universal'.
            // If they exist as 'Universal', they won't match 'mod001'.
            // Use case: User selects "Yamaha R1". We should show "Yamaha R1" specific parts AND "Universal" parts?
            // Usually yes.

            const matchModel = g.model === selectedBrand.id || (g.brandId === 'universal' && g.model === 'Universal');
            // 'Universal' string comes from sheet-to-firebase logic if compatibility text was just "Universal".

            // Search Query
            let matchSearch = true;
            if (searchQuery) {
                const lowerQ = searchQuery.toLowerCase();
                matchSearch = g.name.toLowerCase().includes(lowerQ);
            }

            return matchCat && matchSub && (matchModel || (g.brandId === 'universal' && g.model === 'Universal')) && matchSearch;
        });

    }, [selectedSubCategory, selectedBrand, groups, currentCategoryName, currentSubName, searchQuery]);

    // Map filtered groups to actual product data from catalog
    const displayedProducts = useMemo(() => {
        if (!displayedGroups.length || !Object.keys(catalog).length) return [];
        return displayedGroups.map(group => {
            const product = catalog[group.productId];
            if (!product) {
                console.warn(`Product with ID ${group.productId} not found in catalog.`);
                return null;
            }
            return {
                ...product,
                groupId: group.id, // Add group ID for potential future use (e.g., variant selection)
                // You might want to add group-specific details here if they override product details
                // For now, assuming product details are primary.
            };
        }).filter(Boolean); // Remove any nulls from products not found
    }, [displayedGroups, catalog]);


    return (
        <div className="min-h-screen bg-white font-sans text-gray-900 flex flex-col relative overflow-hidden">
            {/* Header */}
            <Header
                cartCount={totalCartItems}
                onSearch={setSearchQuery} // Note: Header doesn't use onSearch in reference but it was passed?
                // Ref check: Header def: ({ cartCount, onOpenCart, onOpenTracking }) => ...
                // It seems onSearch is not used in Header component in reference code (lines 155-199).
                // But typically search bar is in header. The reference implementation didn't implement search UI in header explicitly?
                // Wait, search is managed via state `searchQuery` but where is the input? 
                // Ah, reference code doesn't have a search input in Header! It only has `Search` icon imported but not used?
                // Let's re-read Header code in reference (lines 155-199).
                // It has `Search` imported, but `Header` component only renders Logo, Links & Cart.
                // Wait, line 3 shows `Search` import.
                // But lines 155-199 do NOT show any input.
                // However, `App` has `searchQuery` state and filtering logic.
                // However, `App` has `searchQuery` state and filtering logic.
                // Maybe it was intended but not implemented in the UI reference.
                // I will pass it anyway or just ignore it. I'll stick to reference implementation: No search bar in header.
                onOpenCart={() => user ? setIsCartOpen(true) : setIsAuthOpen(true)}
                onOpenTracking={() => user ? setIsTrackingOpen(true) : setIsAuthOpen(true)}
                user={user}
                onOpenAuth={() => setIsAuthOpen(true)}
                onLogout={handleLogout}
                config={config}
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
                qrUrl={config.url_qr}
                user={user}
            />

            {/* Modal de Rastreo */}
            <OrderTrackingModal
                isOpen={isTrackingOpen}
                onClose={() => setIsTrackingOpen(false)}
                user={user}
            />

            {/* Modal de Autenticación */}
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

            <div className="flex flex-1 w-full relative h-[calc(100vh-64px)]">

                {/* 1. BRAND SELECTION SCREEN */}
                {!selectedBrand && (
                    <main className="flex-1 w-full bg-gray-50/50 overflow-y-auto">
                        <BrandGrid brands={models} onSelectBrand={handleBrandSelect} />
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
                                systems={systems}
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

                                    <button
                                        onClick={() => { setSelectedCategory(null); setSelectedSubCategory(null); }}
                                        className="font-bold text-[#005a4e] bg-[#e6f4f1] px-2 py-0.5 rounded flex items-center gap-1 hover:bg-[#d0e8e4] transition-colors"
                                    >
                                        {selectedBrand.name}
                                    </button>

                                    {selectedCategory && (
                                        <>
                                            <ChevronRight size={14} className="text-gray-400" />
                                            <button
                                                onClick={() => setSelectedSubCategory(null)}
                                                disabled={!selectedSubCategory}
                                                className={`${!selectedSubCategory ? 'font-bold text-gray-900 cursor-default' : 'hover:text-[#005a4e] hover:underline'}`}
                                            >
                                                {currentCategoryName}
                                            </button>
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
                                    systems={systems}
                                    onSelectCategory={handleCategorySelect}
                                    brandName={selectedBrand.name}
                                />
                            ) : (
                                <ProductContainer
                                    products={displayedGroups} // Now passing Groups
                                    catalog={catalog}          // Pass full catalog for lookup
                                    categoryName={currentSubName || currentCategoryName}
                                    brandName={selectedBrand.name}
                                    addToCart={addToCart}
                                    inventory={inventory}
                                />
                            )}
                        </main>
                    </>
                )}
            </div>
        </div>
    );
}
