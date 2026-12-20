# UltraLink Simulation — Limitations & Transparency

1. **Not a SPICE Circuit Simulator:** Op-amp saturation, `BAT85` nonlinear reverse recovery, diode temperature drift, `MCP6022` phase margin/parasitic breadboard oscillation, and `TC4427A` internal shoot-through crossover currents are **approximated behaviorally**, not solved with vendor SPICE macromodels.
2. **Not a Validated Acoustic Model:** Free-field inverse-square spreading + simple linear attenuation (`dB/m`) does **not** capture room multipath reflections, diffraction, temperature/humidity variance, HVAC/SMPS narrowband ultrasonic interference, or exact transducer polar patterns.
3. **Transducer Parameters Are Unverified:** `R_m ≈ 1 kΩ`, `Q`, ringing build-up/decay time, and actual resonant frequency offset (`f_0`) of the user's physical `TCT40-16T`/`R` units **require LCR/impedance measurement**.
4. **No Physical Proof:** Passing browser tests or seeing clean simulated waveforms does **not** approve hardware for power-up and never implies physical range or reliability.
5. **Fixed Browser/Static Limits:** No Web Serial link to physical UNO R3 boards is active in this static GitHub Pages build.
