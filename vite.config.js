import { syncHandler } from './server/sync.js'
function attach(server) { server.middlewares.use(syncHandler()) }
export default {
  server: {
    fs: {deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/.arles-data/**','**/audio-source/**']},
    watch:{ignored:['**/.arles-data/**']},
  },
  plugins:[{name:'arles',configureServer:attach,configurePreviewServer:attach}],
}
