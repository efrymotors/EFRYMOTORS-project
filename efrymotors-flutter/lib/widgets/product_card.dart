import 'package:flutter/material.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:provider/provider.dart';
import '../models/product.dart';
import '../models/product_group.dart';
import '../providers/store_provider.dart';
import '../providers/auth_provider.dart';
import '../screens/auth_screen.dart';


class ProductCard extends StatefulWidget {
  final ProductGroup group;
  final Map<String, Product> catalog;
  final VoidCallback? onSkuTap;

  const ProductCard({super.key, required this.group, required this.catalog, this.onSkuTap});

  @override
  State<ProductCard> createState() => _ProductCardState();
}

class _ProductCardState extends State<ProductCard> {
  String? _selectedVariantName;
  int _currentImageIndex = 0;

  @override
  void initState() {
    super.initState();
    // Default variant logic
    // We assume widget.group.variants is Map<VariantName, CatalogID>
    if (widget.group.variants.isNotEmpty) {
        // Try to find name for defaultVariant ID, or pick first.
        final defId = widget.group.defaultVariant;
        try {
          if (defId != null) {
            final entry = widget.group.variants.entries.firstWhere(
                (e) => e.value == defId,
                orElse: () => widget.group.variants.entries.first
            );
            _selectedVariantName = entry.key;
          } else {
            _selectedVariantName = widget.group.variants.keys.first;
          }
        } catch (_) {
          _selectedVariantName = widget.group.variants.keys.isNotEmpty ? widget.group.variants.keys.first : null;
        }
    }
  }

  @override
  Widget build(BuildContext context) {
    final storeProvider = Provider.of<StoreProvider>(context);
    final authProvider = Provider.of<AuthProvider>(context);
    final isVip = authProvider.user?.isVip ?? false;
    
    // Current Product Resolution
    Product? currentProduct;
    if (_selectedVariantName != null) {
      final variantId = widget.group.variants[_selectedVariantName];
      if (variantId != null) {
        currentProduct = widget.catalog[variantId];
      }
    }
    
    // Check Stock
    bool isOutOfStock = false;
    if (currentProduct != null) {
       final stock = storeProvider.getProductStock(currentProduct.id);
       isOutOfStock = stock <= 0;
    }
    
    // Explicitly identify if VIP specific values are being used
    final bool usingVipPrice = isVip && currentProduct?.priceVip != null && currentProduct!.priceVip! > 0;
    final bool usingVipDiscount = isVip && ((currentProduct?.discountVip != null && currentProduct!.discountVip! > 0) || (widget.group.discountVip != null && widget.group.discountVip! > 0));
    
    // Fallback display values if catalog lookup fails (shouldn't happen if synced)
    // Use group.listImage / group.listPrice if available, or just empty
    final displayImage = currentProduct?.image ?? widget.group.listImage ?? '';
    
    List<String> displayImages = currentProduct?.images.isNotEmpty == true 
        ? currentProduct!.images 
        : (displayImage.isNotEmpty ? [displayImage] : []);

    final displayPrice = currentProduct?.price ?? widget.group.listPrice ?? 0.0;
        
    final displayDiscount = usingVipDiscount
        ? (currentProduct?.discountVip ?? widget.group.discountVip ?? 0.0)
        : (currentProduct?.discount ?? widget.group.discount);
        
    final displayFinalPrice = usingVipPrice ? currentProduct!.priceVip! : (displayPrice * (1 - displayDiscount / 100));
    final displaySku = currentProduct?.sku ?? '';
    final displayName = currentProduct?.name ?? widget.group.name;
    final displayDesc = currentProduct?.desc ?? '';
    final displayBrandId = widget.group.brandId;
    
    bool hasDiscount = displayDiscount > 0;
    
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: Colors.grey.shade200),
        boxShadow: [
          BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 4, offset: const Offset(0, 2)),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Image Area
          Stack(
            children: [
              AspectRatio(
                aspectRatio: 1.0,
                child: Container(
                   width: double.infinity,
                   decoration: BoxDecoration(
                     color: Colors.grey.shade50,
                     border: Border(bottom: BorderSide(color: Colors.grey.shade100)),
                   ),
                   // padding: const EdgeInsets.all(16),
                   child: displayImages.isNotEmpty 
                     ? Stack(
                         children: [
                           PageView.builder(
                             itemCount: displayImages.length,
                             onPageChanged: (index) {
                               setState(() {
                                 _currentImageIndex = index;
                               });
                             },
                             itemBuilder: (context, index) {
                               return CachedNetworkImage(
                                 imageUrl: displayImages[index],
                                 fit: BoxFit.cover,
                                 placeholder: (context, url) => const Center(child: CircularProgressIndicator(strokeWidth: 2)),
                                 errorWidget: (context, url, err) => const Icon(Icons.broken_image, color: Colors.grey),
                               );
                             },
                           ),
                           if (displayImages.length > 1)
                             Positioned(
                               bottom: 8,
                               left: 0,
                               right: 0,
                               child: Row(
                                 mainAxisAlignment: MainAxisAlignment.center,
                                 children: List.generate(
                                   displayImages.length,
                                   (index) => Container(
                                     margin: const EdgeInsets.symmetric(horizontal: 2),
                                     width: 6,
                                     height: 6,
                                     decoration: BoxDecoration(
                                       shape: BoxShape.circle,
                                       color: _currentImageIndex == index
                                           ? const Color(0xFF005a4e)
                                           : Colors.grey.withOpacity(0.5),
                                     ),
                                   ),
                                 ),
                               ),
                             ),
                         ],
                       )
                     : const Icon(Icons.image_not_supported, color: Colors.grey),
                ),
              ),
              if (hasDiscount)
                Positioned(
                  bottom: 8, right: 8,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
                    decoration: BoxDecoration(
                      color: const Color(0xFFDC2626), 
                      borderRadius: BorderRadius.circular(4),
                      boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.1), blurRadius: 2)],
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.local_offer, size: 10, color: Colors.white),
                        const SizedBox(width: 2),
                        Text(
                          usingVipDiscount ? 'VIP ${displayDiscount.toStringAsFixed(0)}%' : '${displayDiscount.toStringAsFixed(0)}% OFF',
                          style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold),
                        ),
                      ],
                    ),
                  ),
                ),
               Positioned(
                  top: 6, left: 6,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(4),
                      border: Border.all(color: Colors.grey.shade300),
                    ),
                    child: Text(
                      displayBrandId == 'universal' ? 'UNIVERSAL' : displayBrandId.toUpperCase(),
                      style: const TextStyle(
                         color: Colors.black87, 
                         fontSize: 8, 
                         fontWeight: FontWeight.bold,
                         letterSpacing: 0.5,
                      ),
                    ),
                  ),
                ),

            ],
          ),
          
          // Content
          Expanded(
             child: Padding(
               padding: const EdgeInsets.only(left: 12, right: 12, top: 8, bottom: 4),
               child: Column(
                 crossAxisAlignment: CrossAxisAlignment.start,
                 children: [
                   Expanded(
                     child: LayoutBuilder(
                       builder: (context, constraints) {
                         return ClipRect(
                           child: SingleChildScrollView(
                             physics: const NeverScrollableScrollPhysics(),
                             child: ConstrainedBox(
                               constraints: BoxConstraints(minHeight: constraints.maxHeight),
                               child: Column(
                                 crossAxisAlignment: CrossAxisAlignment.start,
                                 children: [
                                   // Top Row: SKU and Variant Dropdown
                                   if (displaySku.isNotEmpty || widget.group.variants.length > 1)
                                     Padding(
                                       padding: const EdgeInsets.only(bottom: 8),
                                       child: Row(
                                         crossAxisAlignment: CrossAxisAlignment.center,
                                         children: [
                                           // SKU
                                           if (displaySku.isNotEmpty)
                                             InkWell(
                                               onTap: widget.onSkuTap,
                                               child: Container(
                                                 padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                                 decoration: BoxDecoration(
                                                   color: const Color(0xFFE6F4F1),
                                                   borderRadius: BorderRadius.circular(4),
                                                 ),
                                                 child: Text(
                                                   displaySku,
                                                   style: const TextStyle(
                                                     color: Color(0xFF005a4e),
                                                     fontWeight: FontWeight.bold,
                                                     fontSize: 12,
                                                     fontFamily: 'monospace',
                                                   ),
                                                 ),
                                               ),
                                             ),
                                           
                                           // Space between
                                           if (displaySku.isNotEmpty && widget.group.variants.length > 1)
                                             const SizedBox(width: 8),

                                           // Variant Dropdown
                                           if (widget.group.variants.length > 1)
                                             Expanded(
                                               child: Container(
                                                 height: 32, // Slightly taller for better touch target
                                                 padding: const EdgeInsets.symmetric(horizontal: 8),
                                                 decoration: BoxDecoration(
                                                   color: const Color(0xFFF4FAF9), // Very light primary color tint
                                                   border: Border.all(color: const Color(0xFF005a4e), width: 1.2), // Primary color border
                                                   borderRadius: BorderRadius.circular(4),
                                                   boxShadow: [
                                                     BoxShadow(color: const Color(0xFF005a4e).withOpacity(0.05), blurRadius: 4, offset: const Offset(0, 2))
                                                   ],
                                                 ),
                                                 child: DropdownButtonHideUnderline(
                                                   child: DropdownButton<String>(
                                                     isExpanded: true, // Make it take full width of container
                                                     isDense: true,
                                                     value: _selectedVariantName,
                                                     icon: const Icon(Icons.keyboard_arrow_down, size: 18, color: Color(0xFF005a4e)), // Primary color icon
                                                     selectedItemBuilder: (BuildContext context) {
                                                       return widget.group.variants.keys.map<Widget>((String name) {
                                                         return Container(
                                                           alignment: Alignment.centerLeft,
                                                           child: Text(
                                                             name,
                                                             maxLines: 1,
                                                             overflow: TextOverflow.ellipsis,
                                                             style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Color(0xFF005a4e)),
                                                           ),
                                                         );
                                                       }).toList();
                                                     },
                                                     style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Color(0xFF005a4e)), // Bold primary color text
                                                     items: widget.group.variants.keys.map((name) {
                                                       return DropdownMenuItem<String>(
                                                         value: name,
                                                         child: Text(
                                                           name,
                                                           maxLines: 1,
                                                           overflow: TextOverflow.ellipsis,
                                                         ),
                                                       );
                                                     }).toList(),
                                                     onChanged: (val) {
                                                       if (val != null) setState(() {
                                                         _selectedVariantName = val;
                                                         _currentImageIndex = 0;
                                                       });
                                                     },
                                                   ),
                                                 ),
                                               ),
                                             ),
                                         ],
                                       ),
                                     ),
                                   // Description (Group Name or Product Name)
                                   Text(
                                     displayName,
                                     style: const TextStyle(
                                       fontWeight: FontWeight.bold,
                                       fontSize: 10,
                                       color: Color(0xFF1F2937), // Matches Filter Button Color
                                       height: 1.1,
                                     ),
                                     maxLines: 2,
                                     overflow: TextOverflow.ellipsis,
                                   ),
                                   if (displayDesc.isNotEmpty) ...[
                                     const SizedBox(height: 2),
                                     // Description
                                     Text(
                                       displayDesc,
                                       style: const TextStyle(fontSize: 10, color: Colors.black87, height: 1.1),
                                       maxLines: 2,
                                       overflow: TextOverflow.ellipsis,
                                     ),
                                   ],
                                   const SizedBox(height: 6), // Buffer to prevent descender clipping
                                 ],
                               ),
                             ),
                           ),
                         );
                       },
                     ),
                   ),
                   
                   // Price & Button
                   Container(
                     padding: const EdgeInsets.only(top: 4),
                     width: double.infinity,
                     decoration: const BoxDecoration(border: Border(top: BorderSide(color: Color(0xFFF3F4F6)))),
                     child: Column(
                       crossAxisAlignment: CrossAxisAlignment.center,
                       children: [
                         if (false)
                            const Text(
                              'PRECIO VIP',
                              style: TextStyle(fontSize: 8, fontWeight: FontWeight.bold, color: Color(0xFFD97706), letterSpacing: 0.5),
                            ),
                         if (hasDiscount)
                           Row(
                             mainAxisAlignment: MainAxisAlignment.center,
                             children: [
                               Text('Bs ${displayPrice.toStringAsFixed(2)}', style: TextStyle(decoration: TextDecoration.lineThrough, color: Colors.grey.shade400, fontSize: 11)),
                               const SizedBox(width: 8),
                               Text(
                                 'Bs ${displayFinalPrice.toStringAsFixed(2)}',
                                 style: TextStyle(
                                   fontSize: 18,
                                   fontWeight: FontWeight.bold,
                                   color: const Color(0xFF111827),
                                 ),
                               ),
                             ],
                           )
                         else
                           Text(
                             'Bs ${displayFinalPrice.toStringAsFixed(2)}',
                             style: TextStyle(
                               fontSize: 18,
                               fontWeight: FontWeight.bold,
                               color: Color(0xFF111827),
                             ),
                           ),
                         const SizedBox(height: 4),
                         SizedBox(
                           width: double.infinity,
                            child: ElevatedButton.icon(
                              onPressed: (currentProduct == null || isOutOfStock) ? null : () {
                                final auth = Provider.of<AuthProvider>(context, listen: false);
                                if (auth.isAuthenticated) {
                                   final productToAdd = currentProduct!.copyWith(
                                     brandId: widget.group.brandId,
                                     discountVip: (currentProduct!.discountVip == null || currentProduct!.discountVip == 0) && (widget.group.discountVip != null && widget.group.discountVip! > 0) ? widget.group.discountVip : currentProduct!.discountVip,
                                     discount: (currentProduct!.discount == 0) && (widget.group.discount > 0) ? widget.group.discount : currentProduct!.discount,
                                     image: displayImages.isNotEmpty ? displayImages.first : '',
                                     images: displayImages,
                                     name: displayName,
                                     desc: displayDesc.isNotEmpty ? displayDesc : widget.group.name,
                                   );
                                   storeProvider.addToCart(productToAdd);
                                   ScaffoldMessenger.of(context).showSnackBar(
                                     const SnackBar(content: Text("Producto añadido"), duration: Duration(milliseconds: 600))
                                   );
                                } else {
                                  Navigator.push(
                                    context,
                                    MaterialPageRoute(builder: (context) => const AuthScreen()),
                                  );
                                }
                              },
                              icon: Icon(isOutOfStock ? Icons.info_outline : Icons.shopping_cart, size: 12),
                             label: Text(isOutOfStock ? 'Agotado' : 'Añadir', style: TextStyle(fontSize: 11)),
                             style: ElevatedButton.styleFrom(
                               backgroundColor: isOutOfStock ? Colors.grey : const Color(0xFF005a4e),
                               foregroundColor: Colors.white,
                               elevation: 1,
                               textStyle: TextStyle(fontWeight: FontWeight.bold),
                               padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 0),
                               minimumSize: const Size(0, 28),
                               tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                               shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(4)),
                             ),
                           ),
                         ),
                       ],
                     ),
                   ),
                 ],
               ),
             ),
          ),
        ],
      ),
    );
  }
}
