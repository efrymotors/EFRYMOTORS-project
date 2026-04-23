import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:cached_network_image/cached_network_image.dart';
import '../providers/store_provider.dart';
import '../providers/auth_provider.dart';
import '../models/brand.dart';

class BrandSelectionScreen extends StatefulWidget {
  const BrandSelectionScreen({super.key});

  @override
  State<BrandSelectionScreen> createState() => _BrandSelectionScreenState();
}

class _BrandSelectionScreenState extends State<BrandSelectionScreen> {
  @override
  void initState() {
    super.initState();
    // Fetch brands when screen loads. 
    // We use addPostFrameCallback or just call it, but listen: false in initState is key usually.
    // However, Future.microtask is safer.
    Future.microtask(() {
      final store = Provider.of<StoreProvider>(context, listen: false);
      // Only fetch if we haven't loaded data yet
      if (!store.hasLoadedData) {
        store.fetchBrands();
        store.fetchCategories();
        store.fetchCatalog();
        store.fetchGroups();
        store.fetchInventory(); // Critical for stock check
        store.fetchStores();
        store.fetchConfig();
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return Consumer<StoreProvider>(
      builder: (context, storeProvider, child) {
        if (storeProvider.isLoading) {
          return const Center(child: CircularProgressIndicator());
        }
        
        // Use the provider's brands, which might fall back to mock if empty (as per my implementation above)
        // Ensure we filter out the pseudo-brands so they don't show up in the grid
        final brands = storeProvider.brands.where(
          (b) => b.name.toUpperCase() != 'PRODUCTOS' && b.name.toUpperCase() != 'ACCESORIOS'
        ).toList();

        return RefreshIndicator(
          onRefresh: () async {
            await storeProvider.refreshInitialData();
            if (context.mounted) {
               await Provider.of<AuthProvider>(context, listen: false).reloadUserRole();
            }
          },
          child: SingleChildScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.all(24),
            child: Column(
            children: [
              const SizedBox(height: 20),
              // Special Cards for Products and Accessories
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16.0),
                child: Row(
                  children: [
                    Expanded(
                      child: _buildSpecialCard(
                        context: context,
                        title: 'PRODUCTOS',
                        iconData: Icons.inventory_2,
                        color: Theme.of(context).primaryColor,
                        onTap: () {
                          storeProvider.selectBrand(const Brand(id: 'productos', name: 'PRODUCTOS', image: ''));
                        },
                      ),
                    ),
                    const SizedBox(width: 16),
                    Expanded(
                      child: _buildSpecialCard(
                        context: context,
                        title: 'ACCESORIOS',
                        iconData: Icons.sports_motorsports,
                        color: Theme.of(context).primaryColor,
                        onTap: () {
                          storeProvider.selectBrand(const Brand(id: 'accesorios', name: 'ACCESORIOS', image: ''));
                        },
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 32),
              
              Text(
                'Repuestos por Modelo',
                style: TextStyle(
                  fontSize: 28,
                  fontWeight: FontWeight.bold,
                  color: Theme.of(context).primaryColor,
                ),
              ),
              const SizedBox(height: 20),
              LayoutBuilder(builder: (context, constraints) {
                int crossAxisCount = 2; // Mobile
                if (constraints.maxWidth > 600) crossAxisCount = 3; // Tablet
                if (constraints.maxWidth > 900) crossAxisCount = 4; // Desktop

                return GridView.builder(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: crossAxisCount,
                    crossAxisSpacing: 24,
                    mainAxisSpacing: 24,
                    childAspectRatio: 0.8,
                  ),
                  itemCount: brands.length,
                  itemBuilder: (context, index) {
                    final brand = brands[index];
                    return GestureDetector(
                      onTap: () {
                        storeProvider.selectBrand(brand);
                      },
                  child: Container(
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: Colors.grey.shade200),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.05),
                          blurRadius: 10,
                          offset: const Offset(0, 4),
                        ),
                      ],
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.center,
                      children: [
                        Expanded(
                          child: Container(
                            color: const Color(0xFFF9FAFB), // gray-50
                            // padding removed to fill space
                            child: CachedNetworkImage(
                              imageUrl: brand.image,
                              fit: BoxFit.cover, // Fill the container
                              placeholder: (context, url) => const Center(child: CircularProgressIndicator()),
                              errorWidget: (context, url, error) => const Icon(Icons.error),
                            ),
                          ),
                        ),
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(16),
                          decoration: const BoxDecoration(
                            border: Border(top: BorderSide(color: Color(0xFFF3F4F6))),
                            color: Colors.white,
                          ),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                brand.name, 
                                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18)
                              ),
                              // Hover effect in React shows this on hover only, 
                              // we will perform a subtle animation or just show it inactive.
                              const Icon(Icons.chevron_right, size: 20, color: Colors.grey),
                            ],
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
    ),
        );
      },
    );
  }

  Widget _buildSpecialCard({
    required BuildContext context,
    required String title,
    required IconData iconData,
    required Color color,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        height: 100, // Compact, button-like height
        decoration: BoxDecoration(
          color: color, // Solid background tint
          borderRadius: BorderRadius.circular(16),
          boxShadow: [
            BoxShadow(
              color: color.withValues(alpha: 0.3),
              blurRadius: 8,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        clipBehavior: Clip.hardEdge,
        child: Stack(
          alignment: Alignment.center,
          children: [
            // Faint oversized watermark icon aligned to the right
            Positioned(
              right: -10,
              bottom: -20,
              child: Icon(
                iconData,
                size: 100,
                color: Colors.white.withValues(alpha: 0.15),
              ),
            ),
            // Centered explicit icon and text
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12.0),
              child: FittedBox(
                fit: BoxFit.scaleDown,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(iconData, color: Colors.white, size: 24),
                    const SizedBox(width: 8),
                    Text(
                      title,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 16,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.5,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
