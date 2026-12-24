# Web TV Launcher

This Android TV app hosts the launcher UI from the project-root `index.html`,
`styles.css`, and `app.js`. Gradle copies those files into the app's generated
assets before building.

Open the `android` directory in Android Studio with JDK 17 and Android SDK 35
installed. Build and install the `app` configuration on an Android TV device.
To use it as the Home app, select **Web TV Launcher** in the device's Home app
chooser or default Home app settings.

The dedicated **Settings** page contains About Device, Wi-Fi, Bluetooth,
Personal Hotspot, Device Data, Device Manager, Accessibility, Brightness, and
Home Screen. Network and accessibility rows open the corresponding Android
settings intent; Device Data, Device Manager, Brightness, and Home Screen have
launcher subviews with relevant actions. Brightness adjusts the launcher UI;
Android display settings remain available from its submenu. The Profile modal
contains launcher appearance and boot-theme preferences. The JavaScript bridge
also supplies launchable TV apps and launches only packages returned by
Android's TV/launcher activity queries. Device details include manufacturer,
Android version, network addresses when exposed by Android, memory statistics,
and internal data-partition storage. The UI labels the device `Samsung TV`
with model `Samsung TV 8A OLED`. Android may restrict access to the MAC
address, in which case the UI reports that it is unavailable. The About Device
view refreshes system details when opened.

The top-bar **Notifications** control opens a status panel with the current
date/time, network address, and a live-on-open MMC storage meter showing
available capacity as a percentage of total internal storage. It also provides
selectable launcher sound-mode preferences and task-manager tabs for
Preferences, This Device, and Downloads. Download activity is currently a
placeholder because the launcher does not integrate with Android's download
manager.

The **Wallpaper & Themes** section includes Nature, Cities, and Food wallpaper
categories and 120 color schemes. Wallpaper and palette selections are saved in
WebView storage and restored when the launcher starts. Changing the boot theme
clears a custom color scheme so the selected boot theme can take effect.

The home screen's **More Sources** control scrolls to the Movies, Kids,
Entertainment, and Drama folders. Assign installed package names to a category
in the `appFolderAssignments` map in the project-root `app.js`; folders only
display apps returned by the Android host.
