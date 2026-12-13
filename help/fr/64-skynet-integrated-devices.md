# Devices intégrés Skynet {#skynet-integrated-devices}

Un **Skynet_Integrated_Device** est un seul élément avec des Devices intégrés. Le premier est le **tube RIMS** : sa résistance et sa sonde de température en font partie. Le second est la [Bouilloire électrique intégrée Skynet](65-skynet-integrated-electric-kettle). Un **Skynet_Integrated_Widget** est un élément avec des IP intégrés, comme les [Raccords Skynet](60-skynet-fittings) (coudes, tés).

Un élément intégré peut être groupé avec d'autres choses, mais ce qui y est intégré ne peut jamais en être retiré (dégroupé).

## Tube RIMS {#rims-tube}

Le tube RIMS a une seule image (pas de choix) : des ouvertures TC en haut à gauche (entrée du moût) et en bas (sortie du moût), chacune avec son IP intégré, le doigt de gant et sa sonde dans le bout gauche, la résistance dans le bout droit avec son boîtier, et le cordon d'alimentation vers le secteur.

### Faire un tube RIMS {#making-a-rims-tube}

Il se fait comme tout autre Device. En **Edit layout**, choisissez **Devices: Skynet > RIMS tube** dans la liste Add et appuyez sur Add. La fenêtre **New Device: RIMS tube** demande, dans le même ordre que pour chaque Device (le modèle Blichmann, règle Skynet 18.47) :

1. **Label**, avec **Label Visible** dessous.
2. **Interface** : la carte à laquelle le tube RIMS est câblé, avec les **Available Ports** de la résistance à côté : la même liste Choose Port que pour chaque Device, qui montre les Ports libres de cette Interface, les meilleurs en premier.
3. Sous **Heating Element** : sa **Control** (**PID**, **Hysteresis**, **Duty Cycle** ou **PWM**), puis la **Temperature Probe** (sonde) de son doigt de gant (elle commence sur Choose Probe) avec ses **Available Ports** à côté. Une sonde 1-Wire (DS18B20) n'a pas de Port : son **1-Wire Index** prend cette place.
4. Les réglages de la Control choisie, et seulement ceux-là. Les petites cases partagent une ligne : **Kp, Ki, Kd** sur une ligne, **Max Output % et Max Integral %** sur la suivante, **Calc Time et Output Window** sur la suivante.
5. **More Settings ⬢** : Active Low, Enabled at Start et Reversed (cooling). Un tube RIMS en a rarement besoin, alors ils attendent derrière le ⬢.

Appuyez ensuite sur **➕ Add Device**. Le tube RIMS va sur le 🔨 Build Tab avec ses deux Devices à côté, et ses Properties s'ouvrent. Les Devices reçoivent des noms proposés comme d'habitude, par exemple `MB_9_PID_RIMS_Heat` et `MB1w1_1_RIMS_Temp`.

Une résistance en **PID** ou **Hysteresis** tient la température que lit sa propre sonde (son Input est réglé pour vous).

### Ses Properties {#its-properties}

Double-cliquez sur le tube RIMS en Edit layout. Ses Properties suivent le modèle : le cadenas et Visible sur la ligne du titre, 1. Label, Label Visible, 2. Tab, Layer Order, 3. Name, puis le Type, ses propres réglages dessous, Flip et Rotate, X Y Width Height sur une ligne et le **Device Type** en dernier. Ses propres réglages sont :

- **Interface** : la carte à laquelle il est câblé, avec les **Available Ports** de la résistance à côté.
- **Heating Element** : sa **Control** (PID, Hysteresis, Duty Cycle ou PWM), la **Temperature Probe** de son doigt de gant avec son Port (ou son 1-Wire Index), et les réglages de cette Control (pour un PID : Setpoint, Kp, Ki, Kd, Max Output, etc.). Changez la Control et les réglages en dessous changent en conséquence. Une résistance en PID ou Hysteresis tient la température que lit sa propre sonde.
- **More Settings ⬢** : Active Low, Enabled at Start et Reversed (cooling).

Enregistrez, et la résistance et sa sonde suivent. Celui dont le nom est encore le nom proposé reçoit le nouveau nom proposé.

Le tube RIMS n'est pas un groupe : comme un coude, ses IP sont intégrés et restent sur ses ouvertures, et il n'a pas d'interrupteur Bundled. Sa résistance et sa sonde ne peuvent pas être supprimées seules ; supprimer le tube RIMS les supprime aussi. Un nouveau tube RIMS est nommé d'après son Label (RIMS, RIMS_2 ...).

Un tube RIMS mis sur un Tab depuis **☰ Menu > Equipment Templates** (le Template **RIMS_Tube**) n'a pas encore de Devices : ouvrez ses Properties et réglez l'Interface et les Ports.

## Doigts de gant {#thermowells}

Un **Thermowell** (doigt de gant) est un Device de température dessiné comme un doigt de gant TC 1.5. Il y en a trois : **Short**, **Medium** et **Long**. Choisissez **Devices: Skynet > Thermowell, Short** (ou Medium, Long) dans la liste Add. Une fenêtre demande **2a. Type of Temperature Probe** (type de sonde) qui y va (une liste déroulante qui commence sur Choose, puis OK) ; puis la fenêtre New Device continue comme pour chaque Device (Interface, Device Type, Available Ports, Label).

## Raccords Skynet TC 1.5 {#skynet-tc-1-5-fittings}

Les Skynet Fitting Templates utilisent les dessins Skynet TC 1.5, avec des courbes plus rondes : **Elbow_90**, **Elbow_45**, **Tee** (un té égal), **End_Cap** et le nouveau **Instrument_Tee**, un té court avec une branche courte et étroite pour une sonde ou un manomètre. Les raccords déjà sur un Tab gardent l'image qu'ils avaient.
