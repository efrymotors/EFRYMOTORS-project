import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../data/mock_data.dart'; // import systems
import '../providers/store_provider.dart';
import '../providers/auth_provider.dart';

class SidebarDrawer extends StatelessWidget {
  const SidebarDrawer({super.key});

  // Helper to map icon names to Icons
  IconData _getIcon(String iconName) {
    switch (iconName) {
      case 'direction': return Icons.explore;
      case 'suspension': return Icons.vibration; 
      case 'electric': return Icons.flash_on;
      case 'brake': return Icons.disc_full;
      case 'motor': return Icons.settings;
      case 'transmission': return Icons.build;
      case 'wheels': return Icons.donut_large;
      case 'traction': return Icons.terrain;
      // Productos
      case 'selladores': return Icons.water_drop;
      case 'lubricantes': return Icons.oil_barrel;
      case 'limpieza': return Icons.format_paint;
      case 'aditivos': return Icons.science;
      case 'herramientas': return Icons.architecture;
      case 'consumibles': return Icons.inventory_2;
      // Accesorios
      case 'cascos': return Icons.sports_motorsports;
      case 'guantes': return Icons.back_hand;
      case 'proteccion': return Icons.security;
      case 'ropa': return Icons.checkroom;

      case 'accessories': return Icons.extension;
      case 'others': return Icons.more_horiz;
      // Fallbacks
      case 'settings': return Icons.settings;
      case 'disc': return Icons.disc_full;
      case 'zap': return Icons.flash_on;
      case 'activity': return Icons.graphic_eq;
      case 'circle_dashed': return Icons.donut_large;
      default: return Icons.category;
    }
  }

  @override
  Widget build(BuildContext context) {
    final store = Provider.of<StoreProvider>(context);

    return Drawer(
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.zero), // Rectangular like web sidebar
      child: Column(
        children: [
          // Header
          Container(
            padding: const EdgeInsets.all(16),
            width: double.infinity,
            decoration: const BoxDecoration(
              color: Color(0xFFFEF9C3), // Yellow-100/200 approximation
              border: Border(bottom: BorderSide(color: Color(0xFFFEF08A))), // Yellow-200
            ),
            child: Row(
              children: [
                const Icon(Icons.settings, size: 18, color: Color(0xFF005a4e)),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'Sistemas para ${store.selectedBrand?.name ?? '...' }',
                    style: const TextStyle(
                      color: Color(0xFF005a4e),
                      fontWeight: FontWeight.bold,
                      fontSize: 14,
                    ),
                  ),
                ),
              ],
            ),
          ),
          // List
          Expanded(
            child: ListView.builder(
              padding: EdgeInsets.zero,
              itemCount: store.systems.length,
              itemBuilder: (context, index) {
                final system = store.systems[index];
                final isSelected = store.selectedCategory == system.id;

                return Column(
                  children: [
                    Container(
                      decoration: BoxDecoration(
                        border: Border(
                           bottom: BorderSide(color: Colors.grey.shade100),
                           left: isSelected 
                             ? const BorderSide(color: Color(0xFF005a4e), width: 4) 
                             : BorderSide.none,
                        ),
                        color: isSelected ? Colors.white : Colors.transparent,
                      ),
                      child: ListTile(
                        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                        leading: Icon(
                          _getIcon(system.iconName),
                          color: isSelected ? const Color(0xFF005a4e) : Colors.grey[700],
                          size: 20,
                        ),
                        title: Text(
                          system.name,
                          style: TextStyle(
                            color: isSelected ? const Color(0xFF005a4e) : Colors.grey[700],
                            fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                            fontSize: 14,
                          ),
                        ),
                        trailing: Icon(
                          isSelected ? Icons.expand_more : Icons.chevron_right,
                          size: 16,
                          color: Colors.grey.shade400,
                        ),
                        selected: isSelected,
                        onTap: () {
                          if (isSelected) {
                            // Optional: toggle off
                            // store.selectCategory(null);
                          } else {
                            store.selectCategory(system.id);
                          }
                        },
                      ),
                    ),
                    if (isSelected)
                      Container(
                        color: Colors.grey.shade100,
                        child: Column(
                          children: system.subcategories.map((sub) {
                            final isSubSelected = store.selectedSubCategory == sub.id;
                            return Material(
                              color: isSubSelected ? const Color(0xFFE6F4F1) : Colors.transparent, // Teal-50
                              child: InkWell(
                                onTap: () {
                                  store.selectSubCategory(sub.id);
                                  if (Scaffold.of(context).hasDrawer && MediaQuery.of(context).size.width < 768) {
                                    Navigator.pop(context);
                                  }
                                },
                                child: Container(
                                  width: double.infinity,
                                  padding: const EdgeInsets.only(left: 60, right: 16, top: 10, bottom: 10),
                                  child: Text(
                                    sub.name,
                                    style: TextStyle(
                                      fontSize: 13,
                                      fontWeight: isSubSelected ? FontWeight.bold : FontWeight.normal,
                                      color: isSubSelected ? const Color(0xFF005a4e) : Colors.grey.shade600,
                                    ),
                                  ),
                                ),
                              ),
                            );
                          }).toList(),
                        ),
                      ),
                  ],
                );
              },
            ),
          ),
          

        ],
      ),
    );
  }
}
