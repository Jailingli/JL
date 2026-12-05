Unicode true
!include "MUI2.nsh"
!include "nsDialogs.nsh"
!include "LogicLib.nsh"
!include "FileFunc.nsh"

Name "库存管理系统"
OutFile "/Users/cheyenne/Desktop/dist/库存管理系统-源码/dist/库存管理系统-二合一-v1.0.0.exe"
InstallDir "$PROGRAMFILES\库存管理系统"
InstallDirRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\InventoryManager" "InstallLocation"
RequestExecutionLevel admin
SetCompressor /SOLID lzma
SetCompressorDictSize 64
ShowInstDetails hide
ShowUnInstDetails hide
AutoCloseWindow false

!define MUI_ICON "/Users/cheyenne/Desktop/dist/库存管理系统-源码/build/icon.ico"
!define MUI_UNICON "/Users/cheyenne/Desktop/dist/库存管理系统-源码/build/icon.ico"
!define APP_EXE "库存管理系统.exe"
!define UNINST_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\InventoryManager"

Var DIALOG
Var RADIO_INSTALL
Var RADIO_PORTABLE
Var MODE

!insertmacro MUI_PAGE_WELCOME

Page custom SelectMode SelectModeLeave

!define MUI_PAGE_CUSTOMFUNCTION_PRE SkipDirPage
!insertmacro MUI_PAGE_DIRECTORY

!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "SimpChinese"

Function SkipDirPage
  ${If} $MODE == 1
    Abort
  ${EndIf}
FunctionEnd

Function SelectMode
  !insertmacro MUI_HEADER_TEXT "选择使用方式" "请根据需求选择一种方式，两种方式功能完全相同"
  nsDialogs::Create 1018
  Pop $DIALOG
  ${If} $DIALOG == error
    Abort
  ${EndIf}

  ${NSD_CreateLabel} 0 0u 100% 22u "库存管理系统 v1.0.0 —— 请选择一个选项："
  Pop $0

  ${NSD_CreateRadioButton} 0 32u 100% 16u "安装到本机（推荐）"
  Pop $RADIO_INSTALL
  ${NSD_Check} $RADIO_INSTALL
  ${NSD_CreateLabel} 20u 48u 100% 30u "解压到系统目录，创建桌面和开始菜单快捷方式，可在控制面板中卸载。"
  Pop $0

  ${NSD_CreateRadioButton} 0 88u 100% 16u "便携模式（免安装）"
  Pop $RADIO_PORTABLE
  ${NSD_CreateLabel} 20u 104u 100% 30u "解压到本文件所在目录，双击即可运行，不写注册表、不建快捷方式，适合 U 盘携带。"
  Pop $0

  nsDialogs::Show
FunctionEnd

Function SelectModeLeave
  ${NSD_GetState} $RADIO_INSTALL $0
  ${If} $0 == ${BST_CHECKED}
    StrCpy $MODE 0
  ${Else}
    StrCpy $MODE 1
  ${EndIf}
FunctionEnd

Section "Main" SEC_MAIN
  ${If} $MODE == 1
    StrCpy $INSTDIR "$EXEDIR\库存管理系统"
  ${EndIf}

  SetOutPath "$INSTDIR"
  File /r "/Users/cheyenne/Desktop/dist/库存管理系统-源码/dist/win-unpacked/*.*"

  ${If} $MODE == 0
    CreateDirectory "$SMPROGRAMS\库存管理系统"
    CreateShortcut "$SMPROGRAMS\库存管理系统\库存管理系统.lnk" "$INSTDIR\${APP_EXE}"
    CreateShortcut "$SMPROGRAMS\库存管理系统\卸载库存管理系统.lnk" "$INSTDIR\卸载.exe"
    CreateShortcut "$DESKTOP\库存管理系统.lnk" "$INSTDIR\${APP_EXE}"
    WriteUninstaller "$INSTDIR\卸载.exe"

    WriteRegStr HKLM "${UNINST_KEY}" "DisplayName" "库存管理系统"
    WriteRegStr HKLM "${UNINST_KEY}" "DisplayVersion" "1.0.0"
    WriteRegStr HKLM "${UNINST_KEY}" "Publisher" "Inventory Manager"
    WriteRegStr HKLM "${UNINST_KEY}" "InstallLocation" "$INSTDIR"
    WriteRegStr HKLM "${UNINST_KEY}" "UninstallString" "$INSTDIR\卸载.exe"
    WriteRegStr HKLM "${UNINST_KEY}" "QuietUninstallString" '"$INSTDIR\卸载.exe" /S'
    WriteRegDWORD HKLM "${UNINST_KEY}" "NoModify" 1
    WriteRegDWORD HKLM "${UNINST_KEY}" "NoRepair" 1

    WriteRegDWORD HKLM "${UNINST_KEY}" "EstimatedSize" 260000
  ${Else}
    Exec '"$INSTDIR\${APP_EXE}"'
  ${EndIf}
SectionEnd

Section "Uninstall"
  Delete "$INSTDIR\卸载.exe"
  Delete "$INSTDIR\${APP_EXE}"
  RMDir /r "$INSTDIR"

  Delete "$SMPROGRAMS\库存管理系统\库存管理系统.lnk"
  Delete "$SMPROGRAMS\库存管理系统\卸载库存管理系统.lnk"
  RMDir "$SMPROGRAMS\库存管理系统"
  Delete "$DESKTOP\库存管理系统.lnk"

  DeleteRegKey HKLM "${UNINST_KEY}"
SectionEnd
