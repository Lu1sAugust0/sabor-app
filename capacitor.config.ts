import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // O nome da sua aplicação Ionic/Angular
  appId: 'com.seunome.saborapp', 
  appName: 'sabor-app',
  
  // O diretório onde o 'npm run build' gera os arquivos (padrão Angular/Ionic)
  webDir: 'www', 
  
  // Opções de configuração para o Android
  server: {
    url: 'http://10.0.2.2:8100',

    cleartext: true, 
    // ESSA LINHA É CRUCIAL PARA AMBIENTES DE PRODUÇÃO (mantida)
    androidScheme: 'https',
  },
  
  // Configurações para o Android (opcional, mas bom ter)
  android: {
    // Força o uso do WebView nativo mais moderno
    allowMixedContent: false
  },
};

export default config;



