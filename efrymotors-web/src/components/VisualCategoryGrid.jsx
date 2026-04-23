import React from 'react';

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

export default VisualCategoryGrid;
