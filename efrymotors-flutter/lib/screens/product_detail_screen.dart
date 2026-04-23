import 'package:flutter/material.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:provider/provider.dart';
import '../models/product.dart';
import '../providers/store_provider.dart';

class ProductDetailScreen extends StatefulWidget {
  final Product product;

  const ProductDetailScreen({super.key, required this.product});

  @override
  State<ProductDetailScreen> createState() => _ProductDetailScreenState();
}

class _ProductDetailScreenState extends State<ProductDetailScreen> {
  int _currentImageIndex = 0;

  @override
  Widget build(BuildContext context) {
    bool hasDiscount = widget.product.discount > 0;
    
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.close, color: Colors.black87),
          onPressed: () => Navigator.of(context).pop(),
        ),
      ),
      body: SafeArea(
        child: Column(
          children: [
             Expanded(
               child: Row(
                 crossAxisAlignment: CrossAxisAlignment.start,
                 children: [
                   // Image Section
                   Expanded(
                     flex: 3,
                     child: Padding(
                       padding: const EdgeInsets.all(16.0),
                       child: Column(
                         children: [
                           Expanded(
                             child: PageView.builder(
                               itemCount: widget.product.images.isNotEmpty ? widget.product.images.length : 1,
                               onPageChanged: (index) {
                                 setState(() {
                                   _currentImageIndex = index;
                                 });
                               },
                               itemBuilder: (context, index) {
                                 final imageUrl = widget.product.images.isNotEmpty ? widget.product.images[index] : widget.product.image;
                                 if (imageUrl.isEmpty) {
                                    return const Center(child: Icon(Icons.image_not_supported, size: 50));
                                 }
                                 return InteractiveViewer(
                                   child: Hero(
                                     tag: index == 0 ? widget.product.id : '${widget.product.id}_$index',
                                     child: CachedNetworkImage(
                                       imageUrl: imageUrl,
                                       fit: BoxFit.contain,
                                       placeholder: (context, url) => const Center(child: CircularProgressIndicator()),
                                       errorWidget: (context, url, error) => const Icon(Icons.broken_image, size: 50),
                                     ),
                                   ),
                                 );
                               },
                             ),
                           ),
                           if (widget.product.images.length > 1)
                             Row(
                               mainAxisAlignment: MainAxisAlignment.center,
                               children: List.generate(
                                 widget.product.images.length,
                                 (index) => Container(
                                   margin: const EdgeInsets.symmetric(horizontal: 4, vertical: 8),
                                   width: 8,
                                   height: 8,
                                   decoration: BoxDecoration(
                                     shape: BoxShape.circle,
                                     color: _currentImageIndex == index
                                         ? const Color(0xFF005a4e)
                                         : Colors.grey.shade300,
                                   ),
                                 ),
                               ),
                             ),
                         ],
                       ),
                     ),
                   ),
                   // Details Section
                   if (MediaQuery.of(context).size.width > 700)
                     Expanded(
                       flex: 2,
                       child: _buildDetails(context, hasDiscount),
                     ),
                 ],
               ),
             ),
             // Mobile Details (if screen is small, render below)
              if (MediaQuery.of(context).size.width <= 700)
                Expanded(
                  child: SingleChildScrollView(child: _buildDetails(context, hasDiscount)),
                ),
          ],
        ),
      ),
    );
  }

  Widget _buildDetails(BuildContext context, bool hasDiscount) {
    return Padding(
       padding: const EdgeInsets.all(24),
       child: Column(
         crossAxisAlignment: CrossAxisAlignment.start,
         children: [
           Text(
             widget.product.brandId.toUpperCase(),
             style: TextStyle(color: Colors.grey.shade600, fontWeight: FontWeight.bold, fontSize: 12),
           ),
           const SizedBox(height: 8),
           Text(
             widget.product.desc,
             style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: Color(0xFF1F2937)),
           ),
           const SizedBox(height: 8),
           Container(
             padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
             decoration: BoxDecoration(color: const Color(0xFFE6F4F1), borderRadius: BorderRadius.circular(4)),
             child: Text(
               'SKU: ${widget.product.sku}',
               style: const TextStyle(color: Color(0xFF005a4e), fontFamily: 'monospace', fontWeight: FontWeight.bold),
             ),
           ),
           const SizedBox(height: 24),
           
           // Specs table
           Text('Especificaciones', style: TextStyle(color: Colors.grey.shade800, fontWeight: FontWeight.bold, fontSize: 16)),
           const SizedBox(height: 8),
           ...widget.product.specs.entries.map((e) => Padding(
             padding: const EdgeInsets.symmetric(vertical: 4),
             child: Row(
               children: [
                 SizedBox(width: 100, child: Text(e.key.toUpperCase(), style: TextStyle(color: Colors.grey.shade600, fontSize: 12))),
                 Expanded(child: Text(e.value.toString(), style: const TextStyle(fontWeight: FontWeight.w500))),
               ],
             ),
           )),

           const Spacer(),
           const Divider(),
           const SizedBox(height: 16),
           
           // Price
           Row(
             crossAxisAlignment: CrossAxisAlignment.end,
             children: [
               if (hasDiscount) ...[
                 Text(
                   'Bs ${widget.product.price.toStringAsFixed(2)}',
                   style: TextStyle(decoration: TextDecoration.lineThrough, color: Colors.grey.shade400, fontSize: 16),
                 ),
                 const SizedBox(width: 8),
               ],
               Text(
                 'Bs ${widget.product.finalPrice.toStringAsFixed(2)}',
                 style: const TextStyle(fontSize: 32, fontWeight: FontWeight.bold, color: Color(0xFFB91C1C)),
               ),
             ],
           ),
           const SizedBox(height: 16),
           SizedBox(
             width: double.infinity,
             height: 50,
             child: ElevatedButton.icon(
               onPressed: () {
                 Provider.of<StoreProvider>(context, listen: false).addToCart(widget.product);
                 Navigator.of(context).pop();
                 ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Producto añadido al carrito')));
               },
               icon: const Icon(Icons.shopping_cart),
               label: const Text('AÑADIR AL CARRITO'),
               style: ElevatedButton.styleFrom(
                 backgroundColor: const Color(0xFF005a4e),
                 foregroundColor: Colors.white,
                 textStyle: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
               ),
             ),
           ),
         ],
       ),
    );
  }
}
