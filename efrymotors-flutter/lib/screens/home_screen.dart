import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/store_provider.dart';
import '../widgets/sidebar_drawer.dart';
import '../widgets/category_grid.dart';
import '../widgets/sub_category_grid.dart';
import '../widgets/product_list.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final store = Provider.of<StoreProvider>(context);
    final isDesktop = MediaQuery.of(context).size.width >= 768;

    return Scaffold(
      // Only show Drawer in AppBar on mobile. On desktop it's permanent.
      drawer: !isDesktop && store.selectedCategory != null ? const SidebarDrawer() : null,
      body: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Desktop Sidebar
          if (isDesktop && store.selectedCategory != null)
            const SizedBox(
              width: 256,
              child: SidebarDrawer(),
            ),
          
          // Main Content
          Expanded(
            child: Column(
              children: [
                // Breadcrumbs bar
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    border: Border(bottom: BorderSide(color: Colors.grey.shade200)),
                    boxShadow: [
                      BoxShadow(color: Colors.black.withValues(alpha: 0.02), blurRadius: 2, offset: const Offset(0, 1)),
                    ],
                  ),
                  child: SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: [
                        InkWell(
                          onTap: () => store.clearSelection(),
                          child: Row(
                            children: [
                              const Icon(Icons.arrow_back, size: 14, color: Color(0xFF4B5563)), // gray-600
                              const SizedBox(width: 6),
                              Text("Inicio", style: TextStyle(fontWeight: FontWeight.w500, color: Colors.grey.shade600, fontSize: 13)),
                            ],
                          ),
                        ),
                        const SizedBox(width: 12),
                        Icon(Icons.chevron_right, size: 14, color: Colors.grey.shade400),
                        const SizedBox(width: 12),
                        
                        // Brand Tag
                        InkWell(
                          onTap: () => store.selectBrand(store.selectedBrand),
                          borderRadius: BorderRadius.circular(4),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                            decoration: BoxDecoration(
                              color: const Color(0xFFE6F4F1),
                              borderRadius: BorderRadius.circular(4),
                            ),
                            child: Text(
                              store.selectedBrand?.name ?? '',
                              style: const TextStyle(
                                color: Color(0xFF005a4e),
                                fontWeight: FontWeight.bold,
                                fontSize: 12,
                              ),
                            ),
                          ),
                        ),
                        
                        if (store.currentCategoryName.isNotEmpty) ...[
                           const SizedBox(width: 12),
                           Icon(Icons.chevron_right, size: 14, color: Colors.grey.shade400),
                           const SizedBox(width: 12),
                           InkWell(
                             onTap: () => store.selectCategory(store.selectedCategory),
                             child: Text(store.currentCategoryName, 
                                 style: TextStyle(
                                   fontWeight: store.selectedSubCategory == null ? FontWeight.bold : FontWeight.normal,
                                   color: store.selectedSubCategory == null ? const Color(0xFF111827) : Colors.grey.shade600,
                                   fontSize: 13
                                 )
                             ),
                           ),
                        ],
                         if (store.currentSubCategoryName.isNotEmpty) ...[
                           const SizedBox(width: 12),
                           Icon(Icons.chevron_right, size: 14, color: Colors.grey.shade400),
                           const SizedBox(width: 12),
                           Text(store.currentSubCategoryName, style: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF111827), fontSize: 13)),
                        ],
                      ],
                    ),
                  ),
                ),
                Expanded(
                  child: store.selectedCategory == null 
                    ? const CategoryGrid() 
                    : const ProductList(),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
