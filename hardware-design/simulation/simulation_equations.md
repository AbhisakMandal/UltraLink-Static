# UltraLink Simulation — Equations & Formulas

| Calculation | Equation | Units |
| :--- | :--- | :--- |
| Timer1 CTC carrier | $f_c = \frac{f_{\text{CLK}}}{2 \cdot N \cdot (1 + \text{OCR1A})}$ | Hz |
| Bit duration & airtime | $T_b = 1/R_b + T_{\text{guard}}$, $T_{\text{frame}} = N_{\text{bits}} \cdot T_b$ | s |
| Differential TX fundamental | $V_{1,\text{rms}} = \frac{4}{\pi} \cdot \frac{V_{\text{DRV}}}{\sqrt{2}}$ | $\text{V}_{\text{rms}}$ |
| TX static reactance | $X_{C0} = \frac{1}{2\pi f_c C_0}$ | Ω |
| BVD parallel `XD1` impedance | $\|Z_{\text{XD1}}\| = \left(\sqrt{(1/R_m)^2 + (1/X_{C0})^2}\right)^{-1}$ | Ω |
| TX peak edge current | $I_{\text{pk}} = \frac{2 V_{\text{DRV}}}{R_{10} + R_{11} + 2 R_O}$ | A |
| TX pure-capacitive power | $P_{\text{cap}} = 4 \cdot C_0 \cdot V_{\text{DRV}}^2 \cdot f_c$ | W |
| RX RC corner attenuation | $\|H_{\text{HP}}\| = \frac{1}{\sqrt{1+(f_{\text{HP}}/f_c)^2}}$, $\|H_{\text{LP}}\| = \frac{1}{\sqrt{1+(f_c/f_{\text{LP}})^2}}$ | V/V |
| RX envelope time constant | $\tau_{\text{env}} = R_8 \cdot C_6$ | s |
| `LM393` hysteresis width | $\Delta V_H \approx V_{CC} \cdot \frac{R_{11}}{R_{11} + R_{12} + R_{13}}$ | V |
| LDO dissipation & junction temp | $P_D = (V_{\text{DRV}} - V_{\text{out}}) \cdot I_{5V}$, $T_J = T_A + P_D \cdot R_{\theta JA}$ | W, °C |
| Illustrative acoustic loss | $A_{\text{dB}} = 20\log_{10}(d/d_0) + \alpha \cdot (d - d_0) - 20\log_{10}(\eta_{\text{align}})$ | dB (est.) |
