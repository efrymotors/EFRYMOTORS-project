import React from 'react';
import { Settings, ChevronDown, ChevronRight } from 'lucide-react';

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

export default Sidebar;
