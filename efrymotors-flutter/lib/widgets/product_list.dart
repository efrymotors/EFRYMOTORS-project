import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/store_provider.dart';
import '../providers/auth_provider.dart';
import 'product_card.dart';

class ProductList extends StatefulWidget {
  const ProductList({super.key});

  @override
  State<ProductList> createState() => _ProductListState();
}

class _ProductListState extends State<ProductList> {
  int? _expandedIndex;

  @override
  Widget build(BuildContext context) {
    final store = Provider.of<StoreProvider>(context);
    final groups = store.displayedGroups;
    final catalog = store.catalog;

    if (groups.isEmpty) {
      return RefreshIndicator(
        onRefresh: () async {
          await store.refreshInitialData();
          if (context.mounted) {
            await Provider.of<AuthProvider>(context, listen: false).reloadUserRole();
          }
        },
        child: CustomScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          slivers: [
            SliverFillRemaining(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: Colors.grey.shade200,
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(Icons.info_outline, size: 40, color: Colors.grey),
                  ),
                  const SizedBox(height: 16),
                  const Text(
                    'No hay productos disponibles',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.black54),
                  ),
                  const SizedBox(height: 8),
                  Text(
                     'No encontramos repuestos en esta categoría compatibles con ${store.selectedBrand?.name}',
                     style: const TextStyle(color: Colors.grey),
                  ),
                ],
              ),
            ),
          ],
        ),
      );
    }

    // Expanded View
    if (_expandedIndex != null && _expandedIndex! < groups.length) {
      return SafeArea(
        bottom: true,
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            children: [
              Align(
                alignment: Alignment.centerLeft,
                child: TextButton.icon(
                  onPressed: () => setState(() => _expandedIndex = null),
                icon: const Icon(Icons.arrow_back),
                label: const Text('Volver a la lista'),
              ),
            ),
            const SizedBox(height: 16),
            Expanded(
              child: ProductCard(
                group: groups[_expandedIndex!], 
                catalog: catalog,
                onSkuTap: () => setState(() => _expandedIndex = null),
              ),
            ),
          ],
        ),
      ),
    );
    }

    return RefreshIndicator(
      onRefresh: () async {
        await store.refreshInitialData();
        if (context.mounted) {
           await Provider.of<AuthProvider>(context, listen: false).reloadUserRole();
        }
      },
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        child: Column(
          children: [
          Row(
            children: [
               // Filters Scrollable
               Expanded(
                 child: store.currentSystem != null 
                  ? SingleChildScrollView(
                     scrollDirection: Axis.horizontal,
                     child: Row(
                       children: [
                          // 'All' Chip
                          _buildCompactChip(
                            label: 'Todos',
                            isSelected: store.selectedSubCategory == null,
                            onTap: () => store.selectSubCategory(null),
                          ),
                          // Subcategories Chips
                          ...store.currentSystem!.subcategories.map((sub) {
                             return _buildCompactChip(
                               label: sub.name,
                               isSelected: store.selectedSubCategory == sub.id,
                               // Toggle logic
                               onTap: () => store.selectSubCategory(store.selectedSubCategory == sub.id ? null : sub.id),
                             );
                          }),
                       ],
                     ),
                  )
                  : const SizedBox.shrink(),
               ),
               
               const SizedBox(width: 8),

               // Brand Filter
               Container(
                 padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                 decoration: BoxDecoration(
                   color: Colors.grey.shade50,
                   border: Border.all(color: Colors.grey.shade200),
                   borderRadius: BorderRadius.circular(4),
                 ),
                 child: Row(
                   children: [
                     const Icon(Icons.filter_list, size: 14, color: Colors.grey),
                     const SizedBox(width: 6),
                     Text('${store.selectedBrand?.name}', style: const TextStyle(fontSize: 12)),
                   ],
                 ),
               ),
            ],
          ),

          const SizedBox(height: 16),

          LayoutBuilder(builder: (context, constraints) {
            int crossAxisCount = 2; 
            if (constraints.maxWidth > 600) crossAxisCount = 3; 
            if (constraints.maxWidth > 900) crossAxisCount = 4;
            if (constraints.maxWidth > 1200) crossAxisCount = 5;

            return GridView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: crossAxisCount,
                crossAxisSpacing: 12,
                mainAxisSpacing: 12,
                childAspectRatio: 0.52,
              ),
              itemCount: groups.length,
              itemBuilder: (context, index) {
                return ProductCard(
                  group: groups[index], 
                  catalog: catalog,
                  onSkuTap: () => setState(() => _expandedIndex = index),
                );
              },
            );
          }),
        ],
      ),
    ),
    );
  }

  Widget _buildCompactChip({required String label, required bool isSelected, required VoidCallback onTap}) {
    return Padding(
      padding: const EdgeInsets.only(right: 6),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(30), // Pill shape
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 200),
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            decoration: BoxDecoration(
              // Use Dark Grey/Black for filters to distinguish from Teal 'Add' buttons
              color: isSelected ? const Color(0xFF1F2937) : Colors.white, 
              borderRadius: BorderRadius.circular(30),
              border: Border.all(
                color: isSelected ? const Color(0xFF1F2937) : Colors.grey.shade300,
                width: 1,
              ),
            ),
            child: Text(
              label,
              style: TextStyle(
                fontSize: 12, 
                fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
                color: isSelected ? Colors.white : Colors.grey.shade700,
              ),
            ),
          ),
        ),
      ),
    );
  }
}
