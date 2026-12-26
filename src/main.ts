import { createApp } from 'vue'
import 'primeicons/primeicons.css'
import './fonts'
import router from './router'
import App from './App.vue'
import './style.css'

createApp(App).use(router).mount('#app')
