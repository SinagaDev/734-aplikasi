#ifndef AppVersion
  #define AppVersion "1.0.0"
#endif

[Setup]
AppId={{734A9E2B-5F41-4C8A-9B73-400000000734}
AppName=Portal Aplikasi 734
AppVersion={#AppVersion}
AppPublisher=KPP Pratama Batulicin (734) - Seksi PKD
DefaultDirName=C:\PortalAplikasi734
DefaultGroupName=Portal Aplikasi 734
AllowNoIcons=yes
PrivilegesRequired=admin
OutputDir=..\release
OutputBaseFilename=Portal-Aplikasi-734-Setup-v{#AppVersion}
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
UninstallDisplayName=Portal Aplikasi 734 - KPP Pratama Batulicin

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "Buat shortcut di Desktop"; GroupDescription: "Shortcut:"
Name: "firewall"; Description: "Buka port 8070 di Windows Firewall (akses LAN kantor)"; GroupDescription: "Jaringan & Server:"; Flags: checkedonce
Name: "autostart"; Description: "Jalankan otomatis saat Windows menyala (Task Scheduler)"; GroupDescription: "Jaringan & Server:"; Flags: checkedonce

[Files]
Source: "..\stage\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Dirs]
Name: "{app}\data"; Permissions: users-modify
Name: "{app}\data\uploads"; Permissions: users-modify

[Icons]
Name: "{group}\Jalankan Portal Aplikasi 734"; Filename: "{app}\start-portal.bat"
Name: "{group}\Buka Dashboard (localhost:8070)"; Filename: "http://localhost:8070/"
Name: "{group}\Hentikan Portal Aplikasi 734"; Filename: "{app}\stop-portal.bat"
Name: "{group}\Uninstall Portal Aplikasi 734"; Filename: "{uninstallexe}"
Name: "{autodesktop}\Portal Aplikasi 734"; Filename: "http://localhost:8070/"; Tasks: desktopicon
Name: "{autodesktop}\Start Server Portal 734"; Filename: "{app}\start-portal.bat"; Tasks: desktopicon

[Run]
Filename: "netsh"; Parameters: "advfirewall firewall delete rule name=""Portal Aplikasi 734 (Port 8070)"""; Flags: runhidden; Tasks: firewall
Filename: "netsh"; Parameters: "advfirewall firewall add rule name=""Portal Aplikasi 734 (Port 8070)"" dir=in action=allow protocol=TCP localport=8070"; Flags: runhidden; Tasks: firewall
Filename: "schtasks"; Parameters: "/Create /F /SC ONSTART /RU SYSTEM /RL HIGHEST /TN ""PortalAplikasi734"" /TR ""\""{app}\start-portal.bat\"""""; Flags: runhidden; Tasks: autostart
Filename: "{app}\start-portal.bat"; Description: "Jalankan server Portal Aplikasi 734 sekarang"; Flags: nowait postinstall skipifsilent
Filename: "http://localhost:8070/"; Description: "Buka Portal Aplikasi 734 di browser"; Flags: shellexec nowait postinstall skipifsilent unchecked

[UninstallRun]
Filename: "schtasks"; Parameters: "/Delete /F /TN ""PortalAplikasi734"""; Flags: runhidden; RunOnceId: "RemoveTask"
Filename: "netsh"; Parameters: "advfirewall firewall delete rule name=""Portal Aplikasi 734 (Port 8070)"""; Flags: runhidden; RunOnceId: "RemoveFirewall"
Filename: "{app}\stop-portal.bat"; Flags: runhidden; RunOnceId: "StopServer"
