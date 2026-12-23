import fs from 'node:fs'
import * as Res from 'resedit'
const bin='build/win/electron.exe'
if(fs.existsSync(bin)){
const exe=Res.NtExecutable.from(fs.readFileSync(bin),{ignoreCert:true})
const res=Res.NtExecutableResource.from(exe)
const icons=Res.Data.IconFile.from(fs.readFileSync('build/shiti.ico'))
for(const g of Res.Resource.IconGroupEntry.fromEntries(res.entries)){
 Res.Resource.IconGroupEntry.replaceIconsForResource(res.entries,g.id,g.lang,icons.icons.map(x=>x.data))
}
for(const v of Res.Resource.VersionInfo.fromEntries(res.entries)){
 for(const language of v.getAllLanguagesForStringValues()){
 v.setStringValues(language,{CompanyName:'Shiti Study',FileDescription:'拾题复习助手',ProductName:'拾题复习助手',OriginalFilename:'Shiti.exe',InternalName:'Shiti',ProductVersion:'1.0.0',FileVersion:'1.0.0'})
 }
 v.outputToResourceEntries(res.entries)
}
res.outputResource(exe);fs.writeFileSync('build/win/Shiti.exe',Buffer.from(exe.generate()));fs.unlinkSync(bin)
}
