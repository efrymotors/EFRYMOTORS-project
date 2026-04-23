import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/store_provider.dart';
import '../providers/auth_provider.dart';
import '../screens/order_tracking_screen.dart';
import '../screens/auth_screen.dart';

class CustomAppBar extends StatelessWidget implements PreferredSizeWidget {
  const CustomAppBar({super.key});

  @override
  Size get preferredSize => const Size.fromHeight(60);

  @override
  Widget build(BuildContext context) {
    final store = Provider.of<StoreProvider>(context);
    final auth = Provider.of<AuthProvider>(context);

    return AppBar(
      title: InkWell(
        onTap: () {
          store.clearSelection();
        },
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            // Logo Box
            Container(
              padding: const EdgeInsets.all(4),
              decoration: BoxDecoration(
                color: Theme.of(context).colorScheme.secondary, // Yellow
                borderRadius: BorderRadius.circular(2),
                border: Border.all(color: Colors.white, width: 2),
              ),
              child: const Icon(Icons.build, color: Colors.black, size: 24),
            ),
            const SizedBox(width: 12),
            // Text
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Text(
                  'EFRYMOTORS',
                  style: TextStyle(
                    fontWeight: FontWeight.w900, // Black font weight
                    fontSize: 20,
                    letterSpacing: -0.5,
                    height: 1.0,
                  ),
                ),
                Text(
                  'REPUESTOS POR MARCA',
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.bold,
                    color: Theme.of(context).colorScheme.secondary,
                    letterSpacing: 1.5,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
      actions: [
        if (auth.isAuthenticated)
          IconButton(
            onPressed: () {
                  Navigator.push(
                    context,
                    MaterialPageRoute(builder: (context) => const OrderTrackingScreen()),
                  );
            },
            icon: const Icon(Icons.history),
            tooltip: 'Mis Pedidos',
          ),
        
        if (auth.isAuthenticated)
          IconButton(
            icon: Stack(
              clipBehavior: Clip.none,
              children: [
                const Icon(Icons.shopping_cart),
                if (store.cart.isNotEmpty)
                  Positioned(
                    right: -4,
                    top: -4,
                    child: Container(
                      padding: const EdgeInsets.all(2),
                      decoration: BoxDecoration(
                        color: Theme.of(context).colorScheme.secondary,
                        shape: BoxShape.circle,
                      ),
                      constraints: const BoxConstraints(
                        minWidth: 16,
                        minHeight: 16,
                      ),
                      child: Text(
                        '${store.cartItemCount}',
                        style: const TextStyle(
                          color: Colors.black,
                          fontSize: 10,
                          fontWeight: FontWeight.bold,
                        ),
                        textAlign: TextAlign.center,
                      ),
                    ),
                  ),
              ],
            ),
            onPressed: () {
                Scaffold.of(context).openEndDrawer();
            },
          ),
        
        const SizedBox(width: 8),

        // Auth / User Button
        if (auth.isAuthenticated)
           IconButton(
             onPressed: () {
               auth.logout();
             },
             icon: const Icon(Icons.logout), // Direct logout icon
             tooltip: "Cerrar Sesión",
           )
        else 
           IconButton(
             onPressed: () {
               Navigator.push(context, MaterialPageRoute(builder: (context) => const AuthScreen()));
             },
             icon: const Icon(Icons.person_outline),
             tooltip: "Ingresar",
           ),
        const SizedBox(width: 16),
      ],
    );
  }
}
