import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
export default defineNuxtPlugin(app => {
 app.vueApp.use(createVuetify({components, directives, theme:{defaultTheme:'village',themes:{village:{dark:false,colors:{primary:'#361565',secondary:'#ad208d',success:'#198468',background:'#e9edf1',surface:'#f9fafc',error:'#c33a54'}},villageDark:{dark:true,colors:{primary:'#cf9bf3',secondary:'#e45bc0',success:'#8ecfb5',background:'#170d29',surface:'#28163e',error:'#ff91b0'}}}},defaults:{VBtn:{rounded:'lg',elevation:0},VTextField:{variant:'outlined',density:'comfortable',color:'primary'},VSelect:{variant:'outlined',density:'comfortable',color:'primary'},VTextarea:{variant:'outlined',density:'comfortable',color:'primary'}}}))
})
