import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

const resources = {
  fr: { translation: {
    dashboard: 'Tableau de bord', orders: 'Commandes', shop: 'Ma boutique',
    settings: 'Paramètres', welcome: 'Bienvenue sur AsPrint',
    overview: 'Vue d’ensemble', todayOrders: 'Commandes du jour',
    pending: 'En attente', processing: 'En cours', completed: 'Terminées',
    recentOrders: 'Commandes récentes', noOrders: 'Aucune commande pour le moment',
    language: 'Langue', appearance: 'Apparence', light: 'Clair', dark: 'Sombre',
    accent: 'Couleur principale', french: 'Français', english: 'Anglais',
    bambara: 'Bambara', arabic: 'Arabe', preparation: 'Votre espace de gestion est prêt.'
  }},
  en: { translation: {
    dashboard: 'Dashboard', orders: 'Orders', shop: 'My shop',
    settings: 'Settings', welcome: 'Welcome to AsPrint',
    overview: 'Overview', todayOrders: "Today's orders",
    pending: 'Pending', processing: 'Processing', completed: 'Completed',
    recentOrders: 'Recent orders', noOrders: 'No orders yet',
    language: 'Language', appearance: 'Appearance', light: 'Light', dark: 'Dark',
    accent: 'Accent color', french: 'French', english: 'English',
    bambara: 'Bambara', arabic: 'Arabic', preparation: 'Your management space is ready.'
  }},
  bm: { translation: {
    dashboard: 'Tableau de bord', orders: 'Commandes', shop: 'Ma boutique',
    settings: 'Paramètres', welcome: 'I ni ce, AsPrint',
    overview: 'Vue d’ensemble', todayOrders: 'Commandes du jour',
    pending: 'En attente', processing: 'En cours', completed: 'Terminées',
    recentOrders: 'Commandes récentes', noOrders: 'Aucune commande pour le moment',
    language: 'Langue', appearance: 'Apparence', light: 'Clair', dark: 'Sombre',
    accent: 'Couleur principale', french: 'Français', english: 'Anglais',
    bambara: 'Bambara', arabic: 'Arabe', preparation: 'Votre espace de gestion est prêt.'
  }},
  ar: { translation: {
    dashboard: 'لوحة التحكم', orders: 'الطلبات', shop: 'متجري',
    settings: 'الإعدادات', welcome: 'مرحباً بك في AsPrint',
    overview: 'نظرة عامة', todayOrders: 'طلبات اليوم',
    pending: 'قيد الانتظار', processing: 'قيد التنفيذ', completed: 'مكتملة',
    recentOrders: 'الطلبات الأخيرة', noOrders: 'لا توجد طلبات حالياً',
    language: 'اللغة', appearance: 'المظهر', light: 'فاتح', dark: 'داكن',
    accent: 'اللون الرئيسي', french: 'الفرنسية', english: 'الإنجليزية',
    bambara: 'البمبرية', arabic: 'العربية', preparation: 'مساحة الإدارة جاهزة.'
  }}
} as const

const savedLanguage = localStorage.getItem('asprint-language') || 'fr'

void i18n.use(initReactI18next).init({
  resources,
  lng: savedLanguage,
  fallbackLng: 'fr',
  interpolation: { escapeValue: false }
})

export default i18n