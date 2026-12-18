# Audit: what Factory Automation was shown as, and what it is

Searched on tag `v2.1-frozen` for: robot, robotic, arm, assembly, conveyor, ladder logic, PLC, pick-and-place, welding, automation, station, control, line. Copy, labels, drawings, models, sequence names, comments, meta tags, README and docs were included.

**What it really is.** A factory keeps the machines it has. AURALISS attaches sensors to them, hardware at the machine reads the sensors and sends the data out live, AURALISS software turns it into trends and alerts, and people watch on a phone and in a web dashboard. The system reads. It never controls or replaces a machine.

## Pictures and sequences

| Where | What was wrong | Now |
|---|---|---|
| Home, "Factory Automation" | An industrial arm built a motor on a conveyor | An existing pump with sensors, its hardware unit, and a phone that shows the data |
| Factory Automation, main sequence | The same arm: load, shape, join, check, pack | "From machine to dashboard" in five steps |
| Factory Automation | Ladder logic, the program of a machine controller | Sensor signatures |
| Factory Automation | Parts sorted on a conveyor | Dashboard views, and Alert and decision |
| Services, three layers | Sensing, data and **control**: "Acts on it, within the limits you set" | Sensors, software and screens |
| Services, calmer line | "After the first station" implied a rebuilt line | Before and after a machine is watched |
| Services, Factory Automation card | Text about robots and controls, no picture | New text and a small motif: sensor, hardware, phone |
| Stage | The models `arm` and `cell`, and the still picture `cell.webp` | Removed |
| Ayam's hologram | A motor | Live readouts |
| Digital Twin | The scan looked like a measuring machine | Thin data lines run from the machine into the twin while it is built |
| Code | The folder `src/stage/robots`, and comments about robots | `src/stage/shared`, comments corrected |
| README, motion inventory | Described the arm, the ladder diagram and the sorting belt | Rewritten. The old sequences are only named as removed. |

## Words

| Where | Before | Now |
|---|---|---|
| Home and meta description | "We automate factories" | "Live data from the machines you already own" |
| Home, "Where does it hurt?" | Work waits between stations. The same part comes out differently. | Nobody notices until it stops. Readings are written down by hand. |
| Home, placeholder quote | "after automation" | "once they could see their machines live" |
| Services, dropdown note | "Machines that run as one line" | "Live data from your machines" |
| Services, summary and card | "Automate the work on the floor". "Robots that take the repetitive lifts" | Sensors on the machines you have, data on your phone |
| Services, "Which one first?" | Two reasons about waiting and manual work | Two reasons about surprise failures and hand-written readings |
| Factory Automation | "Every station, working as one line", five stations, "Robots", "Controls" | Headline options, five plain sentences, what we connect, how a project runs |
| Digital Twin | A copy measured by a sheet of light | A copy built from the same live sensor data |
| Blog, "Where to start with automation" | Choosing a station to automate | Choosing the first machine to watch |
| Contact, agents, products | Nothing about arms or controllers. "Station 3" and "line 2" only name places where readings come from. | Unchanged |

Every new line is a draft.
