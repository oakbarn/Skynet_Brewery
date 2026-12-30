; Skynet Panel installer for Windows (MIT License, Copyright (c) OakBarn Brewery 2026)
;
; Puts the Skynet Panel in C:\Brewing\BrewPanel (changeable), writes Skynet_Brewer.bat there,
; and adds a "Skynet Panel" shortcut to the Desktop and the Start menu.
; On an update a page asks what to do (Rule 9.8): 1 Start Fresh (a real fresh start: nothing of yours is kept, the Import
; folder is emptied too), 2 Modified Fresh Start (Schemas, Processes, users and brew log deleted; Default settings, own
; Profiles, Equipment Profiles, Recipes, own pictures and sounds, backups and Import kept), 3 update and reset all users, or
; 4 update and keep everything (the default, the original No). 1, 2 and 3 have a second warning. Both Fresh Starts run
; lib\freshstart.js, the same file every installer runs. With 3 or 4 you can still replace one of your folders.
; The Full Setup (Rule 9.20) has no choices (OakBarn Brewery, 2026-11-17, Panel Updates Sandbox entry 10): it is always a full
; install that OVERWRITES everything. When it finds a Skynet already installed it shows one warning page, with a link to the Update
; Setup (opens it and closes this one), Close and Do Not Install, and two ways to install (OakBarn Brewery, 2026-11-18): 1 Install
; with no backup (the default: old folders deleted for good) or 2 Install and back up my old folders first (moved, never deleted,
; to <Brewing folder>\Skynet_Backups\Before_Full_Setup_<date>).
;
; Build it with tools/build-release.sh (needs NSIS: "sudo apt install nsis" on Linux), which passes:
;   -DSRC=<the BrewPanel folder of the release (config and processes samples are in its defaults\ folder; the pictures, sounds and Sample Schemas added since the last Update Setup are in it too, Rule 9.22)>  -DVERSION=<version>  -DOUTFILE=<setup .exe to write>
; and, only for the Full Setup (Rule 9.20), -DMEDIA_SRC=<every Skynet picture and sound> and -DSAMPLES_SRC=<every Skynet Sample
; Schema>: the same Setup with all of them inside, added the add-only way (a file already there is never changed or deleted).
; and, only when signing is set up (docs/Code_Signing_Setup.md), -DSIGN_SCRIPT=<tools/sign-exe.sh>: the Setup .exe and the
; Uninstall .exe inside it are then signed with Azure Artifact Signing as they are made (needs NSIS 3.08 or newer).

Unicode true
!include "MUI2.nsh"
!include "LogicLib.nsh"
!include "FileFunc.nsh"
!include "WordFunc.nsh"
!include "nsDialogs.nsh"

!ifndef SRC
  !error "Build this with tools/build-release.sh"
!endif
!ifndef VERSION
  !define VERSION "dev"
!endif
!ifndef OUTFILE
  !define OUTFILE "Skynet_Panel_Update.exe"
!endif
!ifdef SIGN_SCRIPT
  !uninstfinalize 'bash "${SIGN_SCRIPT}" "%1" "Uninstall Skynet Panel.exe"'
  !ifdef MEDIA_SRC
    !finalize 'bash "${SIGN_SCRIPT}" "%1" "Full Setup .exe"'
  !else
    !finalize 'bash "${SIGN_SCRIPT}" "%1" "Setup .exe"'
  !endif
!endif
!define NODE_MIN "22.13.0"
!define PORT "8080"
; the BruControl Importer and its Build page (importer.js)
!define IMPORTER_PORT "8095"
!define IMPORTER_BUILD_PORT "8096"
!define UNINST_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\SkynetBrewer"

Name "Skynet Panel"
OutFile "${OUTFILE}"
; The Full Setup (Rule 9.20) is this same Setup with the Skynet pictures and sounds inside. Only its names and texts differ here.
!ifdef MEDIA_SRC
  !define SETUP_KIND "Full Setup"
  !define SETUP_FILE "Skynet_Panel_Full_Setup_${VERSION}.exe"
!else
  !define SETUP_KIND "Update"
  !define SETUP_FILE "Skynet_Panel_Update_${VERSION}.exe"
!endif
InstallDir "C:\Brewing\BrewPanel"
RequestExecutionLevel user
SetCompressor /SOLID lzma
BrandingText "Skynet Panel ${SETUP_KIND} ${VERSION}"

; The file's Details (right-click > Properties > Details). Virus scanners trust a Setup more when these are filled in and
; the version is a real number that goes up with each build, so it is the build date and time: 2026.11.9.324 is
; 2026-11-09 03:24 (UTC on the release build). The release name (PR295_Skynet-v...) is the Product version. Rule 9.11
; (%-m and the like have no leading zero: NSIS would read 09 as a broken octal number. The Setup is built on Linux.)
!define /date VI_Y "%Y"
!define /date VI_M "%-m"
!define /date VI_D "%-d"
!define /date VI_H "%-H"
!define /date VI_MIN "%-M"
!define /math VI_H100 ${VI_H} * 100
!define /math VI_HM ${VI_H100} + ${VI_MIN}
!define VI_NUM "${VI_Y}.${VI_M}.${VI_D}.${VI_HM}"
VIProductVersion "${VI_NUM}"
VIFileVersion "${VI_NUM}"
VIAddVersionKey "ProductName" "Skynet Panel"
VIAddVersionKey "CompanyName" "OakBarn Brewery"
VIAddVersionKey "LegalCopyright" "Copyright (c) OakBarn Brewery 2026, MIT License"
!ifdef MEDIA_SRC
  VIAddVersionKey "FileDescription" "Skynet Panel Full Setup (with pictures and sounds)"
  VIAddVersionKey "InternalName" "SkynetBrewerFullSetup"
!else
  VIAddVersionKey "FileDescription" "Skynet Panel Setup"
  VIAddVersionKey "InternalName" "SkynetBrewerSetup"
!endif
VIAddVersionKey "FileVersion" "${VI_NUM}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "OriginalFilename" "${SETUP_FILE}"
VIAddVersionKey "Comments" "Installs the Skynet Panel (open source, https://github.com/oakbarn/Skynet_Brewery)"

!define MUI_ICON "skynet.ico"
!define MUI_UNICON "skynet.ico"
; The opening screen shows the version, so the brewer can see which one this Setup installs (OakBarn Brewery, 2026-11-07)
!ifdef MEDIA_SRC
  !define MUI_WELCOMEPAGE_TITLE "Install Skynet Panel (Full)"
  !define WELCOME_WHAT "This puts the Skynet Panel on this computer, with every Skynet picture, sound and Sample Schema, and adds a Skynet Panel shortcut to your Desktop."
!else
  !define MUI_WELCOMEPAGE_TITLE "Skynet Panel Update"
  !define WELCOME_WHAT "This puts the Skynet Panel on this computer and adds a Skynet Panel shortcut to your Desktop."
!endif
!ifdef MEDIA_SRC
  !define WELCOME_UPDATE "This is a Full install: it overwrites everything. To update a Skynet that is already installed, use the Update Setup (Skynet_Panel_Update) instead."
!else
  !define WELCOME_UPDATE "Updating? The next page lets you pick: keep everything, reset all users, or Start Fresh."
!endif
!define MUI_WELCOMEPAGE_TEXT "Version: ${VERSION}$\r$\n$\r$\n${WELCOME_WHAT}$\r$\n$\r$\nIf the panel is already running, close its black command window before you click Next.$\r$\n$\r$\n${WELCOME_UPDATE}"
!define MUI_DIRECTORYPAGE_TEXT_TOP "The panel goes in this folder. C:\Brewing\BrewPanel is recommended."
; What the Start Fresh warning says about the Skynet pictures and sounds
!ifdef MEDIA_SRC
  !define FRESH_MEDIA "this Full Setup puts them back"
!else
  !define FRESH_MEDIA "the Full Setup has them all"
!endif
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_TEXT "Start the Skynet Brain and open the Skynet Panel now"
!define MUI_FINISHPAGE_RUN_FUNCTION StartPanel
!define MUI_FINISHPAGE_SHOWREADME "$INSTDIR\install\ReadMe.txt"
!define MUI_FINISHPAGE_SHOWREADME_TEXT "Show the install notes"
!define MUI_FINISHPAGE_SHOWREADME_NOTCHECKED
; No Media or Sample Schemas Setup to fetch any more (Rule 9.22): the Update Setup brings what is new, the Full Setup has everything.
; Only the Update Setup on a panel with no Skynet pictures yet needs the Full Setup, so its Finish page links to the downloads.
!ifndef MEDIA_SRC
  !define MUI_FINISHPAGE_LINK "Skynet downloads (the Full Setup has every picture, sound and Sample Schema)"
  !define MUI_FINISHPAGE_LINK_LOCATION "https://github.com/oakbarn/Skynet_Brewery/releases/latest"
!endif

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!ifdef MEDIA_SRC
  Page custom FullFoundPage FullFoundLeave
!else
  Page custom UpdateChoicePage UpdateChoiceLeave
!endif
!insertmacro MUI_PAGE_INSTFILES
; Finish page: "Start the BruControl Importer now" beside "Start Skynet Panel now", only when the Importer was added.
; Only one of the two can be ticked (OakBarn Brewery, 2026-11-08). With the Importer added, the Importer is ticked to begin with
; (OakBarn Brewery, 2026-12-18: "If BruControl was a Yes, then the default to open after the finish of the install should be
; defaulted to the BruControl Importer"); with No, Start Skynet Panel is ticked as before. Full and Update Setup alike.
; The Importer is back in this one Setup (OakBarn Brewery, 2026-12-14: "Keep it one exe", Rule 15.4).
!define MUI_PAGE_CUSTOMFUNCTION_SHOW FinishShow
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE FinishLeave
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Var Upgrade
Var Fresh
Var Choice
!ifndef MEDIA_SRC
  Var RadioKeep
  Var RadioUsers
  Var RadioFresh
  Var RadioModified
!endif
Var OldPanel
Var Stamp
Var BrewDir
Var ImporterAdded
Var OpenImporter
Var StopScript
!ifdef MEDIA_SRC
  Var FullBackup
  Var RadioBackup
  Var RadioNoBackup
  Var FullNoBackup
!endif

; ---------------------------------------------------------------- Node.js
; Puts 1 in $R9 when a new enough Node.js is on this computer.
Function FindNode
  StrCpy $R9 0
  nsExec::ExecToStack '"$SYSDIR\cmd.exe" /c "set "PATH=$PROGRAMFILES64\nodejs;%PATH%" & node -v"'
  Pop $0
  Pop $1
  ${If} $0 == 0
    ; "v22.13.0" plus a line break, to "22.13.0"
    StrCpy $1 $1 "" 1
    ${WordFind} "$1" "$\r" "+1" $1
    ${WordFind} "$1" "$\n" "+1" $1
    ${VersionCompare} "$1" "${NODE_MIN}" $2
    ${If} $2 != 2
      StrCpy $R9 1
      DetailPrint "Found Node.js $1"
    ${Else}
      DetailPrint "Node.js $1 is too old (need ${NODE_MIN} or newer)"
    ${EndIf}
  ${Else}
    DetailPrint "Node.js is not installed"
  ${EndIf}
FunctionEnd

Function NeedNode
  Call FindNode
  ${If} $R9 == 1
    Return
  ${EndIf}
  MessageBox MB_YESNOCANCEL|MB_ICONQUESTION "Skynet Panel runs on Node.js (free), and this computer does not have it, or has an old one.$\r$\n$\r$\nYes: install Node.js now. Windows may ask for permission.$\r$\nNo: open the Node.js download page instead, and carry on.$\r$\nCancel: stop." /SD IDNO IDYES install IDNO page
    Abort "Stopped. Nothing was changed."
  install:
    DetailPrint "Installing Node.js with winget (this can take a few minutes)..."
    nsExec::ExecToLog '"$SYSDIR\cmd.exe" /c "winget install --id OpenJS.NodeJS.LTS -e --source winget --accept-package-agreements --accept-source-agreements"'
    Pop $0
    Call FindNode
    ${If} $R9 == 1
      Return
    ${EndIf}
    MessageBox MB_OK|MB_ICONEXCLAMATION "Node.js could not be installed automatically. The download page opens next: install the LTS version, then start Skynet Panel from the Desktop." /SD IDOK
  page:
    ExecShell "open" "https://nodejs.org/en/download"
FunctionEnd

; ---------------------------------------------------------------- Panel still running?
; The install and the uninstall both use it (a file the panel has open, like the brew log, can't be replaced or deleted).
; The uninstall also waits for the BruControl Importer (ports 8095 and 8096), which has files open in the Import folder.
; First Skynet is asked to stop by itself (lib\stoppanel.js, Rule 9.19): only Skynet's own Node.js, never another Node.js
; program, and the normal way, every output Off first. Only if it is still running after that is the user asked to close it.
!macro WaitForPanelStopped UN
Function ${UN}WaitForPanelStopped
  !if "${UN}" == "un."
    StrCpy $StopScript "$INSTDIR\lib\stoppanel.js"
  !else
    ; the new version's copy: the program files are not in place yet
    InitPluginsDir
    File "/oname=$PLUGINSDIR\stoppanel.mjs" "${SRC}\lib\stoppanel.js"
    StrCpy $StopScript "$PLUGINSDIR\stoppanel.mjs"
  !endif
  ${If} ${FileExists} "$StopScript"
  ${AndIf} ${FileExists} "$INSTDIR\server.js"
    DetailPrint "Stopping Skynet Panel if it is running..."
    nsExec::ExecToLog '"$SYSDIR\cmd.exe" /c "set "PATH=$PROGRAMFILES64\nodejs;%PATH%" & node "$StopScript" "$INSTDIR""'
    Pop $0
  ${EndIf}
  check:
    nsExec::ExecToStack '"$SYSDIR\cmd.exe" /c "netstat -ano -p tcp | findstr /r /c:":${PORT} .*LISTENING""'
    Pop $0
    Pop $1
    ${If} $0 == 0
      MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "The panel (or another program) is still running on port ${PORT}.$\r$\n$\r$\nClick its black command window, press Ctrl+C, then close the window. Then click Retry.$\r$\n$\r$\nStill stuck? See Help > Updating to a new version: end Node.js in Task Manager." /SD IDCANCEL IDRETRY check
      Abort "Stopped. Close the panel and run this again."
    ${EndIf}
  !if "${UN}" == "un."
    nsExec::ExecToStack '"$SYSDIR\cmd.exe" /c "netstat -ano -p tcp | findstr /r /c:":${IMPORTER_PORT} .*LISTENING" /c:":${IMPORTER_BUILD_PORT} .*LISTENING""'
    Pop $0
    Pop $1
    ${If} $0 == 0
      MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "The BruControl Importer is still running.$\r$\n$\r$\nClick its black command window, press Ctrl+C, then close the window. Then click Retry." /SD IDCANCEL IDRETRY check
      Abort "Stopped. Close the BruControl Importer and run this again."
    ${EndIf}
  !endif
FunctionEnd
!macroend
!insertmacro WaitForPanelStopped ""
!insertmacro WaitForPanelStopped "un."

; ---------------------------------------------------------------- Your folders on an update
; Moves one of your folders to backups\ so the panel starts it again from the samples. $R0 = folder, $R1 = what is in it.
Function MoveToBackups
  ${If} ${FileExists} "$INSTDIR\$R0\*.*"
    CreateDirectory "$INSTDIR\backups"
    Rename "$INSTDIR\$R0" "$INSTDIR\backups\$R0_$Stamp"
    DetailPrint "Your $R0 folder ($R1) was moved to backups\$R0_$Stamp. The panel starts it again from the samples."
  ${EndIf}
FunctionEnd

Function AskReplaceFolders
  MessageBox MB_YESNO|MB_ICONQUESTION "Keep all your own folders as they are?$\r$\n$\r$\n   config:   your layout, tabs, devices and settings$\r$\n   data:      brew log, users, passwords and logins$\r$\n   media:    your pictures and sounds$\r$\n   processes: your Processes$\r$\n$\r$\nYes (recommended): keep them all.$\r$\nNo: ask me about each one." /SD IDYES IDYES done
  StrCpy $R0 "config"
  StrCpy $R1 "layout, tabs, devices and settings"
  MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "Replace your config folder ($R1) with the sample layout?$\r$\n$\r$\nYes moves yours to backups\config_$Stamp first.$\r$\nNo keeps yours." /SD IDNO IDNO +2
    Call MoveToBackups
  StrCpy $R0 "processes"
  StrCpy $R1 "Processes"
  MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "Replace your processes folder ($R1) with the sample Processes?$\r$\n$\r$\nYes moves yours to backups\processes_$Stamp first.$\r$\nNo keeps yours." /SD IDNO IDNO +2
    Call MoveToBackups
  StrCpy $R0 "data"
  StrCpy $R1 "brew log, users, passwords and logins"
  MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "Start the data folder ($R1) fresh?$\r$\n$\r$\nYes moves yours to backups\data_$Stamp first, and you create the admin account again.$\r$\nNo keeps yours." /SD IDNO IDNO +2
    Call MoveToBackups
  done:
FunctionEnd

; ---------------------------------------------------------------- What this update does (Rule 9.8)
; Shown only when the panel is already in the chosen folder. Three choices (Fritz, 2026-11-06):
;   1 fresh     Start Fresh: a real fresh start, nothing of yours is kept (OakBarn Brewery, 2026-11-13: "A fresh start should be
;               a real Fresh Start with nothing saved" ... "and the Import"; "also delete the Media files"). Only the program stays.
;   2 modified  Modified Fresh Start: Schemas, Processes, users and brew log deleted. Kept: Default settings, your own Mash / Boil /
;               Water Profiles, Equipment Profiles and Recipes, your own pictures and sounds, the backups folders and Import.
;   3 users     Update the program and reset all users: users, passwords, sign-ins and the recovery code are deleted
;   4 keep      Update the program and keep everything (the original No: the default, and what a silent /S update does)
; 1, 2 and 3 each have a warning with No as the default; No goes back to this page and nothing is deleted.
; The page only records the choice in $Choice. Nothing is deleted until the panel is stopped (Section SecMain).
!ifndef MEDIA_SRC   ; the plain Setup only: the Full Setup has no choices (FullFoundPage)
Function UpdateChoicePage
  StrCpy $Choice "keep"
  ${IfNot} ${FileExists} "$INSTDIR\server.js"
    Abort   ; a new install: nothing to choose
  ${EndIf}
  Call FindBrewDir
  !insertmacro MUI_HEADER_TEXT "Skynet Panel is already installed" "Pick what this update does. Your choice is used only after you click Install."
  nsDialogs::Create 1018
  Pop $0
  ${If} $0 == error
    Abort
  ${EndIf}
  ${NSD_CreateLabel} 0 0 100% 14u "Found in $INSTDIR. The program files are always updated."
  Pop $0

  ${NSD_CreateRadioButton} 0 14u 100% 10u "&1. Start Fresh: delete everything, nothing saved"
  Pop $RadioFresh
  ${NSD_CreateLabel} 12u 24u 96% 17u "Like a new install. Every Schema, setting, user, Process, the brew log, the backups, every picture and sound, and the Import folder are deleted for good."
  Pop $0

  ${NSD_CreateRadioButton} 0 42u 100% 10u "&2. Modified Fresh Start"
  Pop $RadioModified
  ${NSD_CreateLabel} 12u 52u 96% 25u "Deletes every Schema, Process, user and the brew log. Kept: Default settings, your own Mash, Boil and Water Profiles, Equipment Profiles, saved Recipes, your own pictures and sounds, the backups and the Import folder."
  Pop $0

  ${NSD_CreateRadioButton} 0 78u 100% 10u "&3. Update the program and reset all users"
  Pop $RadioUsers
  ${NSD_CreateLabel} 12u 88u 96% 17u "Deletes every user, password, sign-in and the recovery code. You make the admin account again. Everything else is kept."
  Pop $0

  ${NSD_CreateRadioButton} 0 106u 100% 10u "&4. Update the program and keep everything (recommended)"
  Pop $RadioKeep
  ${NSD_CreateLabel} 12u 116u 96% 17u "Your Schemas, settings, users and passwords, brew log, Processes, pictures and sounds stay as they are. This is the one already picked."
  Pop $0

  ${NSD_Check} $RadioKeep
  nsDialogs::Show
FunctionEnd
!endif

!ifdef MEDIA_SRC
; The Full Setup's one warning (OakBarn Brewery, 2026-11-17: "If the Install can see a previous install the one warning is allowed
; that explains this is the Full install and will OVERWRITE everything. If Only an Update, get that Update. and then a link to the
; Update and clicking it closes the install. also a Close and Do Not install Option that closes the installer."; 2026-11-18: "Install
; with Backup Yes or Install No Backup"). The only choice is backup or no backup:
; Install always overwrites ($Choice fresh, the same lib\freshstart.js as Start Fresh). Choice 1 (no backup, the default: "I do not
; generally want a backup for a Full install") deletes the old folders for good; choice 2 first moves them to Skynet_Backups.
Function FullFoundPage
  StrCpy $Choice "keep"
  StrCpy $FullNoBackup 1
  ${IfNot} ${FileExists} "$INSTDIR\server.js"
    Abort   ; a new install: no warning
  ${EndIf}
  Call FindBrewDir
  !insertmacro MUI_HEADER_TEXT "Skynet Panel is already installed" "This is the Full install. It will OVERWRITE everything."
  nsDialogs::Create 1018
  Pop $0
  ${If} $0 == error
    Abort
  ${EndIf}
  ${NSD_CreateLabel} 0 0 100% 34u "Found in $INSTDIR.$\r$\nThis is the Full install and it will OVERWRITE everything: every Schema, setting, user and password, Process, the brew log, every picture and sound, and the Import folder ($BrewDir\Import). You make the admin account again."
  Pop $0

  ; Back up or not (OakBarn Brewery, 2026-11-18: "Install with Backup Yes or Install No Backup"; "I do not generally want a backup
  ; for a Full install"). No backup is already picked.
  ${NSD_CreateRadioButton} 0 36u 100% 10u "&1. Install with no backup"
  Pop $RadioNoBackup
  ${NSD_CreateLabel} 12u 46u 96% 10u "Your old folders are deleted for good. They cannot be brought back."
  Pop $0
  ${NSD_CreateRadioButton} 0 58u 100% 10u "&2. Install and back up my old folders first"
  Pop $RadioBackup
  ${NSD_CreateLabel} 12u 68u 96% 17u "Your old folders are moved to $BrewDir\Skynet_Backups\Before_Full_Setup_<date> first, so nothing is lost by mistake."
  Pop $0
  ${NSD_Check} $RadioNoBackup

  ${NSD_CreateLabel} 0 88u 100% 10u "Only want an update? Get the Update Setup instead (it keeps everything):"
  Pop $0
  ${NSD_CreateLink} 0 98u 100% 10u "Get the Update Setup (closes this one)"
  Pop $0
  ${NSD_OnClick} $0 FullGetUpdate
  ${NSD_CreateButton} 0 112u 50% 14u "Close and Do Not Install"
  Pop $0
  ${NSD_OnClick} $0 FullCloseNow
  nsDialogs::Show
FunctionEnd

Function FullGetUpdate
  Pop $0
  ExecShell "open" "https://github.com/oakbarn/Skynet_Brewery/releases/latest"
  Call FullCloseNow
FunctionEnd

; Closes the installer at once, nothing installed (the same as its Cancel button; there is no "are you sure" question)
Function FullCloseNow
  SendMessage $HWNDPARENT ${WM_COMMAND} 2 0
FunctionEnd

Function FullFoundLeave
  StrCpy $Choice "fresh"
  StrCpy $FullNoBackup 0
  ${NSD_GetState} $RadioNoBackup $0
  ${If} $0 == ${BST_CHECKED}
    StrCpy $FullNoBackup 1
  ${EndIf}
FunctionEnd

; Moves (never deletes) your old folders to <Brewing folder>\Skynet_Backups\Before_Full_Setup_<date>, so the overwrite loses nothing
!macro FullBackupOne SRCDIR NAME
  ${If} ${FileExists} "${SRCDIR}\*.*"
    Rename "${SRCDIR}" "$FullBackup\${NAME}"
    ${If} ${FileExists} "${SRCDIR}\*.*"
      DetailPrint "Could not move ${SRCDIR} to the backup (a program still has it open). It is overwritten."
    ${Else}
      DetailPrint "Your ${NAME} folder was moved to $FullBackup\${NAME}"
    ${EndIf}
  ${EndIf}
!macroend
Function FullBackupOld
  StrCpy $FullBackup "$BrewDir\Skynet_Backups\Before_Full_Setup_$Stamp"
  CreateDirectory "$FullBackup"
  !insertmacro FullBackupOne "$INSTDIR\config" "config"
  !insertmacro FullBackupOne "$INSTDIR\data" "data"
  !insertmacro FullBackupOne "$INSTDIR\processes" "processes"
  !insertmacro FullBackupOne "$INSTDIR\media" "media"
  !insertmacro FullBackupOne "$INSTDIR\backups" "backups"
  !insertmacro FullBackupOne "$BrewDir\Import" "Import"
FunctionEnd
!endif

; The Brewing folder (C:\Brewing when the panel is in C:\Brewing\BrewPanel): its Import subfolder is the Importer's
!macro FindBrewDir UN
Function ${UN}FindBrewDir
  ${GetFileName} "$INSTDIR" $0
  ${If} $0 == "BrewPanel"
    ${GetParent} "$INSTDIR" $BrewDir
  ${Else}
    StrCpy $BrewDir "$INSTDIR"
  ${EndIf}
FunctionEnd
!macroend
!insertmacro FindBrewDir ""
!insertmacro FindBrewDir "un."

!ifndef MEDIA_SRC
Function UpdateChoiceLeave
  ${NSD_GetState} $RadioUsers $0
  ${If} $0 == ${BST_CHECKED}
    MessageBox MB_YESNO|MB_ICONEXCLAMATION|MB_DEFBUTTON2 "Reset all users?$\r$\n$\r$\nThese are deleted for good, with no backup:$\r$\n   - every user and password$\r$\n   - every sign-in, on every computer and phone$\r$\n   - the recovery code$\r$\n   - the user name and password the Skynet window remembers$\r$\n$\r$\nKept: your Schemas and settings (config), brew log and saved values (data), Processes (processes), pictures and sounds (media).$\r$\n$\r$\nThe panel then asks you to make the admin account again.$\r$\n$\r$\nYes: reset all users.$\r$\nNo: go back. Nothing is deleted." IDYES +2
      Abort
    StrCpy $Choice "users"
    Return
  ${EndIf}
  ${NSD_GetState} $RadioFresh $0
  ${If} $0 == ${BST_CHECKED}
    MessageBox MB_YESNO|MB_ICONSTOP|MB_DEFBUTTON2 "WARNING: ALL EXISTING DATA WILL BE DELETED.$\r$\n$\r$\nThese are deleted for good, with no backup:$\r$\n   - every Schema, Tab, Device, Widget and setting, Profile and Recipe (config)$\r$\n   - every user, password, sign-in and the recovery code (data)$\r$\n   - the brew log and saved values (data)$\r$\n   - every Process (processes)$\r$\n   - the backups folders$\r$\n   - every picture and sound (media), the Skynet ones too: ${FRESH_MEDIA}$\r$\n   - everything in the Import folder ($BrewDir\Import)$\r$\n   - the user name and password the Skynet window remembers$\r$\n$\r$\nThe panel then starts like a new install: you make the admin account again.$\r$\n$\r$\nYes: delete it all and Start Fresh.$\r$\nNo: go back. Nothing is deleted." IDYES +2
      Abort
    StrCpy $Choice "fresh"
    Return
  ${EndIf}
  ${NSD_GetState} $RadioModified $0
  ${If} $0 == ${BST_CHECKED}
    MessageBox MB_YESNO|MB_ICONEXCLAMATION|MB_DEFBUTTON2 "Modified Fresh Start?$\r$\n$\r$\nThese are deleted for good, with no backup:$\r$\n   - every Schema, Tab, Device, Widget and your own Templates (config)$\r$\n   - every user, password, sign-in and the recovery code (data)$\r$\n   - the brew log and saved values (data)$\r$\n   - every Process (processes)$\r$\n   - the user name and password the Skynet window remembers$\r$\n$\r$\nKept: your Default settings, your own Mash, Boil and Water Profiles, Equipment Profiles, saved Recipes, your own pictures and sounds, the backups folders and the Import folder.$\r$\n$\r$\nYou make the admin account again.$\r$\n$\r$\nYes: Modified Fresh Start.$\r$\nNo: go back. Nothing is deleted." IDYES +2
      Abort
    StrCpy $Choice "modified"
    Return
  ${EndIf}
  StrCpy $Choice "keep"
FunctionEnd
!endif

; Skynet's own clean window (Rule 2.36) keeps a small browser profile of its own. Its saved user name and password
; would be filled in on the new admin setup, so it goes on a reset or a Start Fresh. It is made again, empty, the next time
; the window opens.
Function ForgetWindowLogin
  RMDir /r "$LOCALAPPDATA\SkynetBrewer\AppWindow"
FunctionEnd

; Choice 2: users.json holds the users, their passwords (hashed), contacts and the recovery code; sessions.json the sign-ins.
Function ResetUsers
  Delete "$INSTDIR\data\users.json"
  Delete "$INSTDIR\data\users.json.tmp"
  Delete "$INSTDIR\data\sessions.json"
  Delete "$INSTDIR\data\sessions.json.tmp"
  Call ForgetWindowLogin
  ${If} ${FileExists} "$INSTDIR\data\users.json"
  ${OrIf} ${FileExists} "$INSTDIR\data\sessions.json"
    MessageBox MB_OK|MB_ICONEXCLAMATION "The users could not be reset (a program still has the files open). Restart the computer and run the installer again." /SD IDOK
    DetailPrint "Reset all users: some files could not be deleted."
  ${Else}
    DetailPrint "Reset all users: every user, password, sign-in and the recovery code deleted. Make the admin account again."
  ${EndIf}
FunctionEnd

; Choices 1 and 2: lib\freshstart.js (the new one, so this runs after the program files are in) does the deleting, the same
; way on every computer. A Modified Fresh Start writes the Default settings to config\kept_settings.json; the panel puts
; them back into the new layout on its next start.
Function StartFresh
  Call FindBrewDir
  Call ForgetWindowLogin
  nsExec::ExecToLog '"$SYSDIR\cmd.exe" /c "set "PATH=$PROGRAMFILES64\nodejs;%PATH%" & node "$INSTDIR\lib\freshstart.js" $Choice "$INSTDIR" "$BrewDir\Import""'
  Pop $0
  ${If} $0 != 0
    MessageBox MB_OK|MB_ICONEXCLAMATION "Some files could not be deleted (a program still has them open). What is left is kept. Restart the computer and run the installer again to finish." /SD IDOK
    DetailPrint "Fresh Start: some files could not be deleted."
  ${ElseIf} $Choice == "fresh"
    DetailPrint "Start Fresh: everything of yours deleted. The panel starts again from the samples."
  ${Else}
    DetailPrint "Modified Fresh Start: Schemas, Processes, users and brew log deleted; your Default settings, Profiles, Recipes, pictures, sounds, backups and Import kept."
  ${EndIf}
FunctionEnd

; ---------------------------------------------------------------- Install
Section "Skynet Panel" SecMain
  SectionIn RO
  ${GetTime} "" "L" $0 $1 $2 $3 $4 $5 $6
  StrCpy $Stamp "$2$1$0T$4$5$6"   ; ISO 8601, for example 20261023T113005

  Call NeedNode
  Call WaitForPanelStopped

  ; An update over an existing panel. The release has no config, data, media or processes folders (their samples are in
  ; defaults\), so yours are kept unless you ask to replace one. A copy of the layout goes to config\backups just in case.
  StrCpy $Upgrade 0
  ${If} ${FileExists} "$INSTDIR\server.js"
    StrCpy $Upgrade 1
    StrCpy $Fresh 0
    ${If} $Choice == "fresh"
    ${OrIf} $Choice == "modified"
      StrCpy $Fresh 1   ; lib\freshstart.js runs once the new program files are in (below)
!ifdef MEDIA_SRC
      ${If} $FullNoBackup == 1
        DetailPrint "Install with no backup: your old folders are deleted for good."
      ${Else}
        Call FullBackupOld   ; the Full Setup: old folders moved to Skynet_Backups first (choice 2)
      ${EndIf}
!endif
    ${ElseIf} $Choice == "users"
      Call ResetUsers
      DetailPrint "Updating. Kept as they are: layout and settings (config), brew data and log (data), pictures and sounds (media), processes (processes)."
    ${Else}
      DetailPrint "Updating. Kept as they are: layout and settings (config), brew data, log, users and passwords (data), pictures and sounds (media), processes (processes)."
    ${EndIf}
    ${If} $Fresh == 0
    ${AndIf} ${FileExists} "$INSTDIR\config\brewery.json"
      CreateDirectory "$INSTDIR\config\backups"
      CopyFiles /SILENT "$INSTDIR\config\brewery.json" "$INSTDIR\config\backups\brewery_before_update_$Stamp.json"
    ${EndIf}
    ; The manual is replaced by the new one; the old pages are kept
    ${If} ${FileExists} "$INSTDIR\help\*.md"
      CreateDirectory "$INSTDIR\help\backups\before_update_$Stamp"
      CopyFiles /SILENT "$INSTDIR\help\*.md" "$INSTDIR\help\backups\before_update_$Stamp"
      DetailPrint "Old help pages copied to help\backups\before_update_$Stamp"
    ${EndIf}
    ; The French Help pages too (Rule 11.11)
    ${If} ${FileExists} "$INSTDIR\help\fr\*.md"
      CreateDirectory "$INSTDIR\help\backups\before_update_$Stamp\fr"
      CopyFiles /SILENT "$INSTDIR\help\fr\*.*" "$INSTDIR\help\backups\before_update_$Stamp\fr"
      DetailPrint "Old French help pages copied to help\backups\before_update_$Stamp\fr"
    ${EndIf}
    ${If} $Fresh == 0
      Call AskReplaceFolders
    ${EndIf}
  ${Else}
    DetailPrint "Full install to $INSTDIR"
  ${EndIf}

  ; The older layout put the panel straight in C:\Brewing. Offer to bring its data along.
  StrCpy $OldPanel ""
  ${GetParent} "$INSTDIR" $0
  ${If} $Upgrade == 0
  ${AndIf} ${FileExists} "$0\server.js"
  ${AndIf} ${FileExists} "$0\config\brewery.json"
    MessageBox MB_YESNO|MB_ICONQUESTION "An older panel was found in $0.$\r$\n$\r$\nCopy its brew data, users, layout, processes, pictures and help pages into $INSTDIR?$\r$\n$\r$\nThe old folder is not changed. You can delete it once the new one works." /SD IDYES IDNO +2
      StrCpy $OldPanel "$0"
  ${EndIf}

  ; The panel ships only the 3 Vessel sample (Rule 9.13). The three sample folders older versions put in samples\configs (now set
  ; aside in the Sandbox) are MOVED, never deleted, to backups\old_samples_<date>, so they stop showing under Add a Sample Schema.
  ; Nothing else is touched: your own Schemas are in config\schemas (never here), any other folder in samples\configs stays, and
  ; sample_schemas\ (the Skynet Sample Schemas) only gets new or changed Skynet samples (Rule 9.22).
  !macro MoveOldSample ID
    ${If} ${FileExists} "$INSTDIR\samples\configs\${ID}\*.*"
      CreateDirectory "$INSTDIR\backups\old_samples_$Stamp"
      Rename "$INSTDIR\samples\configs\${ID}" "$INSTDIR\backups\old_samples_$Stamp\${ID}"
      DetailPrint "The old sample ${ID} was moved to backups\old_samples_$Stamp (the panel ships only the 3 Vessel sample now)."
    ${EndIf}
  !macroend
  !insertmacro MoveOldSample "two-vessel-one-pump"
  !insertmacro MoveOldSample "brewzilla-brew-day"
  !insertmacro MoveOldSample "oakbarn-brucontrol"
  ; Program files are always replaced. The panel copies the samples in defaults\ into any folder you don't have on its first start.
  ; Official Skynet (Rule 9.14): the panel makes its program files Read-only once it has checked them, so take that off first
  ; (only Read-only is taken off; nothing is deleted).
  ${If} ${FileExists} "$INSTDIR\server.js"
    Call CoreWritable
  ${EndIf}
  SetOutPath "$INSTDIR"
  File /r /x sample_schemas "${SRC}\*.*"
  ; Skynet Sample Schemas added or changed since the last Update Setup (Rule 9.22): a changed one replaces the older copy of that
  ; Skynet sample. It is only used to make a New Schema, so a Schema already made from it (the user's own copy) is never touched.
!if /FileExists "${SRC}\sample_schemas\*.*"
  SetOutPath "$INSTDIR\sample_schemas"
  File /r "${SRC}\sample_schemas\*.*"
  SetOutPath "$INSTDIR"
  DetailPrint "Added the new and changed Skynet Sample Schemas. Your own Schemas were not touched."
!endif
  ${If} $Fresh == 1
    Call StartFresh
  ${EndIf}
  ${If} $OldPanel != ""
    DetailPrint "Copying data from $OldPanel"
    CreateDirectory "$INSTDIR\config"
    CreateDirectory "$INSTDIR\processes"
    CreateDirectory "$INSTDIR\media"
    CopyFiles /SILENT "$OldPanel\config\brewery.json" "$INSTDIR\config\brewery.json"
    ${If} ${FileExists} "$OldPanel\data\*.*"
      CopyFiles /SILENT "$OldPanel\data" "$INSTDIR"
    ${EndIf}
    CopyFiles /SILENT "$OldPanel\processes\*.*" "$INSTDIR\processes"
    CopyFiles /SILENT "$OldPanel\scripts\*.*" "$INSTDIR\processes"   ; earlier trial versions called it scripts
    CopyFiles /SILENT "$OldPanel\media\*.*" "$INSTDIR\media"
    CopyFiles /SILENT "$OldPanel\help\*.*" "$INSTDIR\help"
  ${EndIf}

!ifdef MEDIA_SRC
  ; The Full Setup (Rule 9.20): every Skynet picture and sound, added only (Rule 9.12, Rule #1), and every Skynet Sample Schema
  ; (the newest copy, Rule 9.22). It comes after the overwrite (Start Fresh), so everything Skynet's is back.
  SetOverwrite off
  SetOutPath "$INSTDIR\media"
  File /r "${MEDIA_SRC}\*.*"
  SetOverwrite on
!ifdef SAMPLES_SRC
  SetOutPath "$INSTDIR\sample_schemas"
  File /r "${SAMPLES_SRC}\*.*"
!endif
  SetOutPath "$INSTDIR"
  DetailPrint "Added every Skynet picture, sound and Sample Schema."
!else
  ; A panel with no Skynet pictures yet (a new computer that used this Update Setup): the Full Setup has them all (Rule 9.22)
  ${IfNot} ${FileExists} "$INSTDIR\media\Images\Skynet\*.*"
    DetailPrint "No Skynet pictures and sounds yet. On a new computer use the Skynet Panel Full Setup: it has every picture, sound and"
    DetailPrint "Sample Schema (https://github.com/oakbarn/Skynet_Brewery/releases/latest). Each Update Setup then brings what is new."
  ${EndIf}
!endif

  ; The start file. It finds this folder by itself, and installs Node.js if it is ever missing.
  CopyFiles /SILENT "$INSTDIR\install\windows\Skynet_Brewer.bat" "$INSTDIR\Skynet_Brewer.bat"
  ; Stops the Brain running in the Background (Rule 6.32): Start menu > Skynet Panel > Stop the Skynet Brain
  CopyFiles /SILENT "$INSTDIR\install\windows\Skynet_Stop_Brain.bat" "$INSTDIR\Skynet_Stop_Brain.bat"
  ; Opens the panel window (Rule 6.32): Start menu > Skynet Panel > Open Skynet Panel. Starts the Brain first if it is not running.
  CopyFiles /SILENT "$INSTDIR\install\windows\Skynet_Panel.bat" "$INSTDIR\Skynet_Panel.bat"
  ; The Import folder, always made (Fritz, 2026-11-06): the Brewing folder's Import subfolder (C:\Brewing\Import when the
  ; panel is in C:\Brewing\BrewPanel). The BruControl Importer (Rule 15.4) saves its Schema files there, and BeerSmith or other
  ; programs can save their files there too. Never deleted by an uninstall: it holds your files.
  Call FindBrewDir
  CreateDirectory "$BrewDir\Import"
  DetailPrint "Import folder: $BrewDir\Import"

  ; Shortcuts. "Start in" is the panel folder.
  SetOutPath "$INSTDIR"
  CreateShortCut "$DESKTOP\Skynet Panel.lnk" "$INSTDIR\Skynet_Brewer.bat" "" "$INSTDIR\install\windows\skynet.ico" 0
  ; One icon on the Desktop (OakBarn Brewery, 2026-12-02: "exe putting 2 desktop icons on the desktop"; one icon only,
  ; Rule 6.32). Open Skynet Panel stays in the Start menu. The product is called Skynet Panel (OakBarn Brewery, 2026-12-17: "We
  ; should call it Skynet Panel"): the Skynet Brewer icon, Start menu folder and Uninstall an earlier Setup made are taken away.
  Delete "$DESKTOP\Skynet Brewer.lnk"
  RMDir /r "$SMPROGRAMS\Skynet Brewer"
  CreateDirectory "$SMPROGRAMS\Skynet Panel"
  CreateShortCut "$SMPROGRAMS\Skynet Panel\Skynet Panel.lnk" "$INSTDIR\Skynet_Brewer.bat" "" "$INSTDIR\install\windows\skynet.ico" 0
  CreateShortCut "$SMPROGRAMS\Skynet Panel\Open Skynet Panel.lnk" "$INSTDIR\Skynet_Panel.bat" "" "$INSTDIR\install\windows\skynet.ico" 0 SW_SHOWMINIMIZED
  CreateShortCut "$SMPROGRAMS\Skynet Panel\Stop the Skynet Brain.lnk" "$INSTDIR\Skynet_Stop_Brain.bat" "" "$INSTDIR\install\windows\skynet.ico" 0
  Call AskImporter
  CreateShortCut "$SMPROGRAMS\Skynet Panel\Panel folder.lnk" "$INSTDIR"
  CreateShortCut "$SMPROGRAMS\Skynet Panel\Uninstall Skynet Panel.lnk" "$INSTDIR\Uninstall Skynet Panel.exe"

  ; USB boards (Arduino Mega and friends) need the serialport package, and loading ESP32 firmware needs esptool-js. Not fatal
  ; if there is no internet. They live in node_modules, which no Setup touches, so an Update after a Full Setup skips the
  ; download (OakBarn Brewery, 2026-12-29: "It should have been done with a full install", Rule 9.27): install\usbready.js
  ; checks each one is there and new enough for this version's package.json, and only then is npm install left out.
  Call FindNode
  ${If} $R9 == 1
    nsExec::ExecToLog '"$SYSDIR\cmd.exe" /c "set "PATH=$PROGRAMFILES64\nodejs;%PATH%" & cd /d "$INSTDIR" & node install\usbready.js"'
    Pop $0
    ${If} $0 != 0
      DetailPrint "Getting the USB support package (needs internet, at most 10 minutes)..."
      ; A slow or stuck internet never holds the Setup: after 10 minutes it gives up and says so (the start file tries again).
      nsExec::ExecToLog /TIMEOUT=600000 '"$SYSDIR\cmd.exe" /c "set "PATH=$PROGRAMFILES64\nodejs;%PATH%" & cd /d "$INSTDIR" & npm install --no-audit --no-fund"'
      Pop $0
      ${If} $0 != 0
        DetailPrint "Could not get the USB package. The panel still works; Skynet Panel tries again each time it starts."
      ${EndIf}
    ${EndIf}
  ${EndIf}

  WriteUninstaller "$INSTDIR\Uninstall Skynet Panel.exe"
  Delete "$INSTDIR\Uninstall Skynet Brewer.exe"
  WriteRegStr HKCU "${UNINST_KEY}" "DisplayName" "Skynet Panel"
  WriteRegStr HKCU "${UNINST_KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNINST_KEY}" "Publisher" "OakBarn Brewery"
  WriteRegStr HKCU "${UNINST_KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNINST_KEY}" "DisplayIcon" "$INSTDIR\install\windows\skynet.ico"
  WriteRegStr HKCU "${UNINST_KEY}" "UninstallString" '"$INSTDIR\Uninstall Skynet Panel.exe"'
  WriteRegDWORD HKCU "${UNINST_KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINST_KEY}" "NoRepair" 1
SectionEnd

; The BruControl Importer, the second door of the same program (Rule 15.4), is a choice (Fritz, 2026-11-06; back in this one
; Setup 2026-12-14). Its program files are always there (they are the Panel's own); Yes adds its start file and shortcuts, No
; leaves them out (and takes away the shortcuts of an earlier install). On an update, the answer you gave last time is the default.
Function AskImporter
  ${If} ${FileExists} "$INSTDIR\Skynet_Importer.bat"
    MessageBox MB_YESNO|MB_ICONQUESTION "Will you import a BruControl configuration on this computer?$\r$\n$\r$\nIf you are a BruControl Brewer and want to import a BruControl .brucfg Configuration File, answer Yes. If you are not a BruControl Brewer, answer No.$\r$\n$\r$\nYes: add the Skynet BruControl Importer (a Desktop and Start menu shortcut). It turns a BruControl config file into a Skynet Schema and saves it in $BrewDir\Import.$\r$\nNo: leave it out. You can run this Setup again to add it later." /SD IDYES IDYES add IDNO leave
  ${Else}
    MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "Will you import a BruControl configuration on this computer?$\r$\n$\r$\nIf you are a BruControl Brewer and want to import a BruControl .brucfg Configuration File, answer Yes. If you are not a BruControl Brewer, answer No.$\r$\n$\r$\nYes: add the Skynet BruControl Importer (a Desktop and Start menu shortcut). It turns a BruControl config file into a Skynet Schema and saves it in $BrewDir\Import.$\r$\nNo: leave it out. You can run this Setup again to add it later." /SD IDNO IDYES add IDNO leave
  ${EndIf}
  add:
    CopyFiles /SILENT "$INSTDIR\install\windows\Skynet_Importer.bat" "$INSTDIR\Skynet_Importer.bat"
    CreateShortCut "$SMPROGRAMS\Skynet Panel\Skynet BruControl Importer.lnk" "$INSTDIR\Skynet_Importer.bat" "" "$INSTDIR\install\windows\importer.ico" 0
    CreateShortCut "$DESKTOP\Skynet BruControl Importer.lnk" "$INSTDIR\Skynet_Importer.bat" "" "$INSTDIR\install\windows\importer.ico" 0
    ; and one in the Import folder, where its Schema files go (Fritz, 2026-11-06)
    CreateShortCut "$BrewDir\Import\Skynet BruControl Importer.lnk" "$INSTDIR\Skynet_Importer.bat" "" "$INSTDIR\install\windows\importer.ico" 0
    DetailPrint "Added the Skynet BruControl Importer"
    StrCpy $ImporterAdded 1
    Return
  leave:
    Delete "$INSTDIR\Skynet_Importer.bat"
    Delete "$SMPROGRAMS\Skynet Panel\Skynet BruControl Importer.lnk"
    Delete "$DESKTOP\Skynet BruControl Importer.lnk"
    Delete "$BrewDir\Import\Skynet BruControl Importer.lnk"
FunctionEnd

; Official Skynet (Rule 9.14, lib/official.js): the core program files (the same list as CORE there) lose their Read-only mark.
; Only the core: your config, data, media, processes and help files are never touched.
!macro CoreWritable UN
Function ${UN}CoreWritable
  nsExec::Exec '"$SYSDIR\attrib.exe" -R "$INSTDIR\server.js"'
  Pop $0
  nsExec::Exec '"$SYSDIR\attrib.exe" -R "$INSTDIR\importer.js"'
  Pop $0
  nsExec::Exec '"$SYSDIR\attrib.exe" -R "$INSTDIR\package.json"'
  Pop $0
  nsExec::Exec '"$SYSDIR\attrib.exe" -R "$INSTDIR\lib\*" /S'
  Pop $0
  nsExec::Exec '"$SYSDIR\attrib.exe" -R "$INSTDIR\public\*" /S'
  Pop $0
  nsExec::Exec '"$SYSDIR\attrib.exe" -R "$INSTDIR\templates\*" /S'
  Pop $0
  nsExec::Exec '"$SYSDIR\attrib.exe" -R "$INSTDIR\firmware\*" /S'
  Pop $0
  nsExec::Exec '"$SYSDIR\attrib.exe" -R "$INSTDIR\install\*" /S'
  Pop $0
  nsExec::Exec '"$SYSDIR\attrib.exe" -R "$INSTDIR\samples\*" /S'
  Pop $0
FunctionEnd
!macroend
!insertmacro CoreWritable ""
!insertmacro CoreWritable "un."

; No Start with Windows question (OakBarn Brewery, 2026-11-30: "remove that option on any exe"): a user can put a shortcut in their own
; Startup folder (Help 190 says how). The Setup never adds or removes one; Uninstall still removes the Skynet Panel one, as it deletes
; everything
Function StartPanel
  ExecShell "open" "$INSTDIR\Skynet_Brewer.bat"
FunctionEnd

; The Finish page's "Start the BruControl Importer now" tick box. It sits under "Show the install notes" (130u = the
; Modern UI's 110u for that box + 20u) and is only there when you answered Yes to the BruControl question.
; It and "Start Skynet Panel now" are one or the other: ticking one unticks the other, so only one program starts.
Function FinishShow
  StrCpy $OpenImporter ""
  ${If} $ImporterAdded == 1
    ${NSD_CreateCheckbox} 120u 130u 195u 10u "Start the BruControl Importer now"
    Pop $OpenImporter
    SetCtlColors $OpenImporter "${MUI_TEXTCOLOR}" "${MUI_BGCOLOR}"
    ${NSD_OnClick} $OpenImporter FinishImporterClick
    ${NSD_OnClick} $mui.FinishPage.Run FinishRunClick
    ; a BruControl Brewer opens the Importer first: it ticked, Start Skynet Panel unticked
    ${NSD_Check} $OpenImporter
    ${NSD_Uncheck} $mui.FinishPage.Run
  ${EndIf}
FunctionEnd

Function FinishImporterClick
  Pop $0
  ${NSD_GetState} $OpenImporter $0
  ${If} $0 == ${BST_CHECKED}
    ${NSD_Uncheck} $mui.FinishPage.Run
  ${EndIf}
FunctionEnd

Function FinishRunClick
  Pop $0
  ${NSD_GetState} $mui.FinishPage.Run $0
  ${If} $0 == ${BST_CHECKED}
  ${AndIf} $OpenImporter != ""
    ${NSD_Uncheck} $OpenImporter
  ${EndIf}
FunctionEnd

Function FinishLeave
  ${If} $OpenImporter != ""
    ${NSD_GetState} $OpenImporter $0
    ${If} $0 == ${BST_CHECKED}
      ; the Importer only: make sure Skynet Panel does not start too
      ${NSD_Uncheck} $mui.FinishPage.Run
      ExecShell "open" "$INSTDIR\Skynet_Importer.bat"
    ${EndIf}
  ${EndIf}
FunctionEnd

; ---------------------------------------------------------------- Uninstall
; Uninstall deletes everything, like Start Fresh (Rule 9.19, OakBarn Brewery 2026-11-13: an uninstall left the Import folder,
; its BruControl test files and the brew log behind). One red warning first; No cancels and nothing is deleted. The panel
; and the BruControl Importer must be stopped first, or Windows can't delete the files they have open (the brew log).
Section "Uninstall"
  Call un.FindBrewDir
  MessageBox MB_YESNO|MB_ICONSTOP|MB_DEFBUTTON2 "WARNING: UNINSTALL DELETES EVERYTHING.$\r$\n$\r$\nThese are deleted for good, with no backup:$\r$\n   - Skynet Panel and the BruControl Importer ($INSTDIR)$\r$\n   - every Schema, Tab, Device, Widget and setting, Profile and Recipe$\r$\n   - every user, password and sign-in, the brew log and saved values$\r$\n   - every Process and the backups folders$\r$\n   - every picture and sound, your own and the Skynet ones$\r$\n   - everything in the Import folder ($BrewDir\Import), your BruControl files too$\r$\n$\r$\nNot removed: helper programs you installed, like Node.js or Tailscale. Remove them in Settings > Apps if you no longer want them.$\r$\n$\r$\nTo keep something, click No, copy it somewhere else, then uninstall again.$\r$\n$\r$\nYes: delete it all.$\r$\nNo: stop. Nothing is deleted." /SD IDYES IDYES go
    Abort "Stopped. Nothing was deleted."
  go:
  Call un.WaitForPanelStopped
  ; the program files are Read-only (Official Skynet, Rule 9.14): take that off, or Windows would not let them be removed
  Call un.CoreWritable
  Delete "$DESKTOP\Skynet Brewer.lnk"
  Delete "$DESKTOP\Skynet Panel.lnk"
  Delete "$DESKTOP\Skynet BruControl Importer.lnk"
  Delete "$SMSTARTUP\Skynet Panel.lnk"
  RMDir /r "$SMPROGRAMS\Skynet Panel"
  Delete "$SMSTARTUP\Skynet Brewer.lnk"
  RMDir /r "$SMPROGRAMS\Skynet Brewer"
  DeleteRegKey HKCU "${UNINST_KEY}"
  ; the Skynet window's own small browser profile (its remembered user name and password)
  RMDir /r "$LOCALAPPDATA\SkynetBrewer"
  ; the Uninstall .exe runs from a copy in TEMP, so the whole folder can go
  RMDir /r "$INSTDIR"
  RMDir /r "$BrewDir\Import"
  ; the Brewing folder itself, only when nothing else is left in it (a file of yours there is never touched)
  ${If} "$BrewDir" != "$INSTDIR"
    RMDir "$BrewDir"
  ${EndIf}
  ${If} ${FileExists} "$INSTDIR\*.*"
  ${OrIf} ${FileExists} "$BrewDir\Import\*.*"
    MessageBox MB_OK|MB_ICONEXCLAMATION "Some files could not be deleted: a program still has them open.$\r$\n$\r$\nRestart the computer, then delete $BrewDir by hand." /SD IDOK
  ${EndIf}
SectionEnd
