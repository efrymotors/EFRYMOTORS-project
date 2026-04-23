import React from 'react';
import { Bike, ChevronRight } from 'lucide-react';

const BrandGrid = ({ brands, onSelectBrand }) => (
    <div className="p-8 max-w-[1600px] mx-auto animate-in fade-in duration-500">
        <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-[#005a4e] mb-2 flex items-center justify-center gap-3">
                <Bike size={32} />
                Selecciona tu modelo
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
                    <div className="w-full aspect-square bg-gray-50 flex items-center justify-center overflow-hidden">
                        <img
                            src={brand.image}
                            alt={brand.name}
                            className="w-full h-full object-cover mix-blend-multiply group-hover:scale-110 transition-transform duration-500"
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

export default BrandGrid;
