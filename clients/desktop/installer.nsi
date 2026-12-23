Unicode true
Name "拾题复习助手"
OutFile "../../安装包/拾题复习助手-Windows-x64-安装.exe"
InstallDir "$LOCALAPPDATA\Programs\ShitiStudy"
RequestExecutionLevel user
Icon "../build/shiti.ico"
UninstallIcon "../build/shiti.ico"
SetCompressor /SOLID lzma
SetCompressorDictSize 32
!include "MUI2.nsh"
!define MUI_FINISHPAGE_RUN "$INSTDIR\Shiti.exe"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "SimpChinese"
Section
 SetOutPath "$INSTDIR"
 File /r "../build/win/*"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 CreateShortCut "$DESKTOP\拾题复习助手.lnk" "$INSTDIR\Shiti.exe"
 CreateShortCut "$SMPROGRAMS\拾题复习助手.lnk" "$INSTDIR\Shiti.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ShitiStudy" "DisplayName" "拾题复习助手"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ShitiStudy" "DisplayIcon" "$INSTDIR\Shiti.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ShitiStudy" "DisplayVersion" "1.0.0"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ShitiStudy" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd
Section "Uninstall"
 Delete "$DESKTOP\拾题复习助手.lnk"
 Delete "$SMPROGRAMS\拾题复习助手.lnk"
 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ShitiStudy"
 !include "../build/remove.nsh"
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
SectionEnd
