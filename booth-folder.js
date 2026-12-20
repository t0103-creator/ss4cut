const boothFolderSupported = window.isSecureContext &&
 typeof window.showDirectoryPicker === 'function' && typeof indexedDB !== 'undefined'

async function withBoothFolderStore(mode, operation) {
 const db = await new Promise((resolve,reject)=>{
  const open=indexedDB.open('ss4cut-frame-folders',1)
  open.onupgradeneeded=()=>open.result.createObjectStore('folders')
  open.onsuccess=()=>resolve(open.result)
  open.onerror=()=>reject(open.error)
  open.onblocked=()=>reject(new Error('폴더 저장소가 다른 탭에서 사용 중이에요.'))
 })
 try {
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction('folders',mode)
   const result=operation(tx.objectStore('folders'))
   tx.oncomplete=()=>resolve(result.result)
   tx.onabort=()=>reject(tx.error||new Error('폴더 연결을 저장할 수 없어요.'))
  })
 } finally { db.close() }
}

function readBoothFolder(){
 return boothFolderSupported
  ? withBoothFolderStore('readonly',store=>store.get(localBoothKey))
  : Promise.resolve(null)
}
function rememberBoothFolder(handle){
 return withBoothFolderStore('readwrite',store=>handle?store.put(handle,localBoothKey):store.delete(localBoothKey))
}

async function readFolderFrames(folder,strip){
 const frames=[]
 let scanned=0
 for await (const [name,handle] of folder.entries()){
  if(handle.kind!=='file'||!/\.png$/i.test(name))continue
  if(scanned++>=500)break
  try{
   const file=await handle.getFile()
   if(file.size<24||file.size>12_000_000)continue
   const header=new DataView(await file.slice(0,24).arrayBuffer())
   if(header.getUint32(0)!==0x89504e47||header.getUint32(4)!==0x0d0a1a0a||header.getUint32(12)!==0x49484452)continue
   const height=header.getUint32(20)
   if(header.getUint32(16)!==1200||(strip?(height!==3552&&height!==3600):height!==1130))continue
   frames.push({id:'local:'+name,name,localFile:file})
  }catch{
   // A file can be removed or become unavailable while the folder is syncing.
  }
 }
 return frames.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}))
}
