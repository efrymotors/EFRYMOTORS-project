import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:package_info_plus/package_info_plus.dart';
import 'package:url_launcher/url_launcher.dart';
import 'services/data_service.dart';
import 'theme/theme.dart';
import 'providers/store_provider.dart';
import 'providers/auth_provider.dart';
import 'screens/brand_selection_screen.dart';
import 'screens/home_screen.dart';
import 'widgets/custom_app_bar.dart';
import 'widgets/cart_drawer.dart';

import 'package:firebase_core/firebase_core.dart';
import 'firebase_options.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  try {
    await Firebase.initializeApp(
      options: DefaultFirebaseOptions.currentPlatform,
    );
    print("✅ Firebase Initialized Configuration: ${DefaultFirebaseOptions.currentPlatform.appId}");
  } catch (e) {
    print("❌ Firebase Initialization Error: $e");
  }
  runApp(const EfryMotorsApp());
}

class EfryMotorsApp extends StatelessWidget {
  const EfryMotorsApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => StoreProvider()),
        ChangeNotifierProvider(create: (_) => AuthProvider()),
      ],
      child: MaterialApp(
        title: 'EfryMotors',
        debugShowCheckedModeBanner: false,
        theme: AppTheme.lightTheme,
        home: const MainLayout(),
      ),
    );
  }
}

class MainLayout extends StatefulWidget {
  const MainLayout({super.key});

  @override
  State<MainLayout> createState() => _MainLayoutState();
}

class _MainLayoutState extends State<MainLayout> {
  @override
  void initState() {
    super.initState();
    _checkForUpdates();
  }

  Future<void> _checkForUpdates() async {
    // Small delay to ensure context is ready or app is fully mounted visually
    await Future.delayed(const Duration(seconds: 2));
    if (!mounted) return;

    final dataService = DataService();
    final appConfig = await dataService.checkAppVersion();
    
    if (appConfig != null) {
      final latestVerKey = appConfig.containsKey('latest_version') ? 'latest_version' : 'lastest_version';
      
      if (appConfig[latestVerKey] != null) {
        final latestVersion = appConfig[latestVerKey].toString();
        final downloadUrl = appConfig['download_url'] as String?;
        
        final packageInfo = await PackageInfo.fromPlatform();
        final currentVersion = "${packageInfo.version}+${packageInfo.buildNumber}";

        if (_isUpdateAvailable(currentVersion, latestVersion)) {
          if (mounted) {
            _showUpdateDialog(downloadUrl);
          }
        }
      }
    }
  }

  bool _isUpdateAvailable(String current, String latest) {
    // Current: "1.0.3+4", Latest: "1.0.4+3"
    String cVer = current.contains('+') ? current.split('+')[0] : current;
    String lVer = latest.contains('+') ? latest.split('+')[0] : latest;

    List<int> currentParts = cVer.split('.').map((e) => int.tryParse(e) ?? 0).toList();
    List<int> latestParts = lVer.split('.').map((e) => int.tryParse(e) ?? 0).toList();
    
    for (int i = 0; i < latestParts.length; i++) {
        if (i >= currentParts.length) return true; 
        if (latestParts[i] > currentParts[i]) return true;
        if (latestParts[i] < currentParts[i]) return false;
    }
    
    // Versions match exactly (e.g. 1.0.3 == 1.0.3), check build numbers
    int cBuild = current.contains('+') ? (int.tryParse(current.split('+')[1]) ?? 0) : 0;
    int lBuild = latest.contains('+') ? (int.tryParse(latest.split('+')[1]) ?? 0) : 0;
    return lBuild > cBuild;
  }

  void _showUpdateDialog(String? url) {
    showDialog(
      context: context,
      barrierDismissible: true, 
      builder: (context) => AlertDialog(
        title: const Text("Nueva Versión Disponible"),
        content: Text("Hay una nueva versión de la aplicación disponible. Actualiza para obtener las últimas mejoras."),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text("Más tarde"),
          ),
          FilledButton(
            onPressed: () {
              Navigator.pop(context);
              if (url != null) {
                _launchUrl(url);
              }
            },
            child: const Text("Actualizar"),
          ),
        ],
      ),
    );
  }

  Future<void> _launchUrl(String url) async {
     final uri = Uri.parse(url);
     if (await canLaunchUrl(uri)) {
       await launchUrl(uri, mode: LaunchMode.externalApplication);
     } else {
       print("Could not launch $url");
     }
  }

  @override
  Widget build(BuildContext context) {
    final store = Provider.of<StoreProvider>(context);
    final selectedBrand = store.selectedBrand;

    return PopScope(
      canPop: selectedBrand == null,
      onPopInvokedWithResult: (bool didPop, Object? result) {
        if (didPop) return;
        store.goBack();
      },
      child: Scaffold(
        appBar: const CustomAppBar(),
        endDrawer: const CartDrawer(),
        body: selectedBrand == null 
          ? const BrandSelectionScreen() 
          : const HomeScreen(), 
      ),
    );
  }
}
