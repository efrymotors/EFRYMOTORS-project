import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../data/mock_data.dart';
import '../providers/store_provider.dart';

class CategoryGrid extends StatelessWidget {
  const CategoryGrid({super.key});
  
  // Reuse helper
  IconData _getIcon(String iconName) {
    switch (iconName) {
      case 'direction': return Icons.explore;
      case 'suspension': return Icons.vibration; // or grid_goldenratio, tune
      case 'electric': return Icons.flash_on;
      case 'brake': return Icons.disc_full;
      case 'motor': return Icons.settings;
      case 'transmission': return Icons.build;
      case 'wheels': return Icons.donut_large;
      case 'traction': return Icons.terrain; // or moving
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
      // Fallbacks for old data if any (though we replaced them)
      case 'zap': return Icons.flash_on;
      case 'activity': return Icons.graphic_eq;
      case 'circle_dashed': return Icons.donut_large;
      case 'disc': return Icons.disc_full;
      default: return Icons.category;
    }
  }

  @override
  Widget build(BuildContext context) {
    final store = Provider.of<StoreProvider>(context);

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          LayoutBuilder(builder: (context, constraints) {
            int crossAxisCount = 3; // Mobile default to 3 for smaller cards
            if (constraints.maxWidth > 700) crossAxisCount = 4; 
            if (constraints.maxWidth > 1000) crossAxisCount = 6;

            return GridView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                 crossAxisCount: crossAxisCount,
                 crossAxisSpacing: 12, // Reduced spacing
                 mainAxisSpacing: 12,
                 childAspectRatio: 0.9, // Slightly taller than wide to fit text
              ),
              itemCount: store.systems.length,
              itemBuilder: (context, index) {
                final system = store.systems[index];
                return GestureDetector(
                   onTap: () => store.selectCategory(system.id),
                   child: Container(
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(8), // Reduced radius
                        border: Border.all(color: Colors.grey.shade200),
                        boxShadow: [
                           BoxShadow(color: Colors.black.withOpacity(0.03), blurRadius: 4, offset: const Offset(0, 2)),
                        ],
                      ),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                           Container(
                              width: 50, height: 50, // Smaller icon container
                              decoration: BoxDecoration(
                                color: Colors.grey.shade50, // Neutral background
                                shape: BoxShape.circle,
                              ),
                              child: Icon(
                                 _getIcon(system.iconName),
                                 size: 24, // Smaller icon
                                 color: Colors.grey.shade700, // Neutral icon color
                              ),
                           ),
                           const SizedBox(height: 8),
                           Padding(
                             padding: const EdgeInsets.symmetric(horizontal: 4.0),
                             child: Text(
                                 system.name,
                                 textAlign: TextAlign.center,
                                 style: TextStyle(
                                   fontWeight: FontWeight.w600, 
                                   fontSize: 12, // Smaller font
                                   color: Colors.grey.shade800,
                                 ),
                                 maxLines: 2,
                                 overflow: TextOverflow.ellipsis,
                             ),
                           ),

                        ],
                      ),
                   ),
                );
              },
            );
          }),
        ],
      ),
    );
  }
}
