// Видео YouTube по модулям. Первое в списке — основная лекция, дальше короткие ролики.
// Названия, авторы и длина записаны с YouTube 24 декабря 2026 года.

// Полный курс FinQuiz Pro: [модуль, id, секунды, год программы, название если отличается от модуля]
const F = `
QM1 39B6momZUCc 2694 2027
QM1 lFrxwyBJ6qs 1051 2026 Rates and Returns
QM2 eZpufGXXq3k 2784 2027
QM3 K3pjgFRbv6I 3372 2027
QM4 UzcVBLvjV3Y 4988 2027
QM4 WusTmWUWtr0 1090 2026 Time Value of Money in Finance
QM5 EVqA4DbJlyA 1449 2026 Statistical Measures of Asset Returns
QM6 is4WGA4-M7w 891 2026 Probability Trees and Conditional Expectations
QM7 UrahqsmrelM 1301 2026 Hypothesis Testing
QM7 bOTnePllDz0 740 2026 Estimation and Inference
QM7 kLAJxQeXM1w 265 2026 Parametric and Non-Parametric Tests of Independence
QM8 Y0l9zhcaqzM 954 2026 Portfolio Mathematics
QM9 e9qAm36NPXc 823 2026 Simulation Methods
QM10 2H6K4Z18oOs 639 2026 Simple Linear Regression
QM11 CdyOnW62Y90 901 2026 Introduction to Big Data Techniques
EC1 27rnAR8RaPo 2141 2027
EC2 R1PHRsWMEB8 1155 2027
EC3 8OJ5G_h5rIY 1261 2027
EC4 xVVPn5ETShg 1322 2027
EC5 rIvNm4Mz8cE 1359 2027
EC6 sMg0IMb0qg4 675 2027
EC7 P-d0NQ8aANo 1213 2027
EC8 BnmzfQcOZBk 486 2027
CF1 pgagMoipGOg 481 2027
CF2 Uox_LKJIhQ0 915 2027
CF3 xd37XWohe1g 626 2027
CF4 4hs4nbBLBBY 1378 2027
CF5 8T87fLNFdMc 1119 2027
CF6 6jBkrUMqdIA 1073 2027
CF7 7RxzgYXmMk8 611 2027
FS1 nZ_TviK9IWY 556 2027
FS1 z9Qu4U1OW5E 820 2027 Introduction to Financial Statement Analysis, Part 2
FS2 HpZ7-nKVBjM 1556 2027
FS3 PqQOtNPHZiU 1781 2027
FS4 BaLPqL2_hps 1070 2027
FS5 cmAuHg_bgAg 1295 2027
FS6 MSbeebN1cMY 1043 2027
FS7 rapZrX93J8A 986 2027
FS8 pqj4j57RZ6U 1068 2027
FS9 JhA_XWAHsdI 1080 2027
FS10 unzrPjQPAtA 1740 2027
FS11 fjr24CNyQkA 2460 2027
FS12 d4Y1MBhv7KE 1560 2027
EQ1 xQY71yCiqn8 2640 2026 Overview of Equity Securities
EQ2 xQY71yCiqn8 2640 2026 Overview of Equity Securities
EQ3 AOtoOS4WsHI 7500 2026 Market Organization and Structure
EQ3 OEt_Bm-0I_A 3960 2026 Security Market Indexes
EQ4 yivBQJe3ttg 5100 2026 Equity Valuation: Concepts and Basic Tools
EQ5 vdoXPDaR6-g 3480 2026 Market Efficiency
EQ5 yivBQJe3ttg 5100 2026 Equity Valuation: Concepts and Basic Tools
EQ6 yivBQJe3ttg 5100 2026 Equity Valuation: Concepts and Basic Tools
EQ7 yivBQJe3ttg 5100 2026 Equity Valuation: Concepts and Basic Tools
EQ8 NNyMenVV6pk 3120 2026 Company Analysis: Forecasting
EQ9 N6DlJoOWAQk 2460 2026 Industry and Competitive Analysis
EQ10 d1Gtxrx7R60 2280 2026 Company Analysis: Past and Present
EQ11 d1Gtxrx7R60 2280 2026 Company Analysis: Past and Present
EQ12 HTytCATw-hU 4980 2027 Capital Market Theory, CML, CAPM, SML and Beta
FI1 R4EHHWFiZ6s 900 2027
FI2 9qqm6LMrwbg 1620 2027
FI3 MXgD9Mtu9Es 1140 2027
FI4 ebpoOsWhvsU 1560 2027
FI5 Azer2zvukok 660 2027
FI6 9VV4x8SyZGc 671 2027
FI7 1wwonPQquwQ 900 2027
FI8 L8lWJHAHJ_E 687 2027
FI9 3HLsos4y058 1080 2027
FI10 A7Cp7vIqLk0 866 2027
FI11 odqDOu46XXI 900 2027
FI12 P2u9ZCajCfo 1080 2027
FI13 VWSWTLd65_g 1080 2027
FI14 cbhJWQN62Oo 1200 2027
FI15 c5vcO3SvuT4 676 2027
FI16 gdEg4Z9PGZ4 1320 2027
FI17 8-HM0Jdtn6U 1080 2027
FI18 QcEae2T-JjI 1500 2027
FI19 q-da_tXJhfI 1440 2027
DE1 k9kQ1avOHvg 742 2027
DE2 CAY-Q8tHSY4 2460 2027
DE3 p9frqJtkJ0g 786 2027
DE4 hAGXgqaOWhg 1560 2027
DE5 IsUZKP4UTME 1500 2027
DE6 n9Gq3TYwaks 1140 2027
DE7 I5xvmxZqb10 813 2027
DE8 Dp6Nl_WnNvA 1980 2027
DE9 De3KgOIxOJk 1680 2027
DE10 xfQRmnRIZNM 960 2027
AL1 -6DttehnLDg 1860 2027
AL2 BPYS1CFG1uM 1740 2027
AL3 _MvgPs_-o6U 2520 2027
AL4 RbfIjqUe9Hg 2520 2027
AL5 dLaazU0yuhI 2160 2027
AL6 cmd7rP_fT2E 2640 2027
AL7 L2YyF9BKmRE 3180 2027
PC1 zOykE6RslpU 4320 2027
PC2 HTytCATw-hU 4980 2027 Capital Market Theory, CML, CAPM, SML and Beta
PC3 QIVebk8B_Pc 3660 2027
PC4 UqMEgz5W0zo 4260 2027
PC5 ruSR76jRrEI 3780 2027
PC6 EiPDSsIgas4 7560 2027
ET1 LalyW-mSiU4 3447 2027
ET2 ulQvcJsfieA 1987 2027
ET3 blRxYLK7K6g 4980 2027
ET4 OzIty7x4_aI 3240 2027
ET5 BvECsDIqi0w 4869 2027
ET6 9sqVx9xIyp0 2852 2027
ET7 0caZCsf9YvY 3027 2027
ET8 -P9nKigri4g 2552 2027
ET9 cKe2XUU0zuE 3071 2027`;

// Короткие ролики: [id, секунды, автор, модули, название]
const RO = "Ryan O'Connell, CFA, FRM";
const S = `
unHD_hIzbRM 338 R QM1,QM2 | How to Annualize Monthly Returns in Excel (Simple vs Log)
fB0Q1PvrBb4 213 R QM1 | What Is Inflation? How Rising Prices Affect Your Money
8vaRM_TJxgA 545 R QM4,FI1,FI6 | Calculate Bond Price and Yield to Maturity
ExPK9V2wf1g 279 R QM5 | Standard Deviation in Finance: Volatility Explained
RrvhvrakBnU 340 R QM5 | Skewness and Kurtosis Explained
Rquj8fzL1RE 346 R QM5 | Correlation Explained in 6 Minutes
Ie8vRsWFlDs 335 R QM6 | Normal Distribution in Finance Explained
MrVJSizFJhs 712 R QM6 | Expected Shortfall and Conditional VaR Explained
1ZIEQcDjsTc 712 R QM7 | Hypothesis Testing Explained: T-Tests, P-Values and Z-Scores
dFAW075Mo_s 240 R QM7 | Type 1 and Type 2 Errors Explained in 4 Minutes
0MJ8efrrXLA 209 R QM8 | Calculating Risk and Return of a Two Asset Portfolio
SS5JkPYmAoc 336 R QM8 | Portfolio Standard Deviation Calculation in Excel
InJ1alATnRw 275 R PC1,QM8 | Modern Portfolio Theory: The Math Behind Diversification
akSDGvNlpF8 143 R QM9 | Value at Risk (VaR): Historical Method Explained
OFr4JPK12DE 489 R QM9 | Stock Portfolio Monte Carlo Simulation in Excel
hPAgoXg-IaE 212 R QM10 | Linear Regression Explained Visually
D2M0nufkW-g 163 R QM10,EQ12 | How to Estimate the Beta of a Stock in Excel
C9TMrGoVfIc 298 R EC1 | Break-Even Analysis Explained in 5 Minutes
WU-yBhwlVo8 262 R EC1,EQ10 | Economies of Scale Explained
HiJjJL-39e0 240 R EC1 | What Is Game Theory? Explained in 4 Minutes
NwqP8IcYpYs 315 R EC2 | Business Cycles Explained in 5 Minutes
EumYreFPaQA 435 R EC2 | The 1929 Stock Market Crash and the Great Depression
GRSoaLSqudw 248 R EC3 | Fiscal Policy: Expansionary and Contractionary
30dspB-Q1x8 336 R EC3,FI5 | Crowding Out Effect Explained
D5gs323WGCY 663 R EC4,EC3 | Monetary and Fiscal Policy, Interest Rates and the Yield Curve
Vu1DV2MmEoM 282 R EC4 | What Is the Federal Reserve? Monetary Policy Explained
EmyvAuql6EM 292 R EC4 | Quantitative Easing Explained
fYdL5XOWE-E 327 R EC4 | Why Does the Fed Target 2% Inflation Instead of 0%?
dTZSVJlm3cY 550 R EC5 | Bretton Woods: The Deal That Made the Dollar King
oooFzvU2BlY 230 R EC7 | Exchange Rates Explained in 4 Minutes
BE1s1maOGwI 380 R EC8 | Triangular Arbitrage With Bid and Ask
gKbVs3p1Obs 486 R EC8 | Interest Rate Parity Explained
UV37Q0umHLY 253 R AL1,AL3,CF1 | What Is Private Equity Investing? Explained Simply
_PI5PmnIgvE 276 R AL3,CF2 | What Is a Leveraged Buyout (LBO)?
8ofpDvUQWIA 682 R FS10,CF3,ET1 | The Enron Scandal
aoPvXe8MRsg 232 R CF4 | Working Capital: The Metric That Predicts Cash Problems
YDpf00QHY0I 268 R CF5 | How to Calculate NPV and IRR in Excel
crMSEf3_8X0 295 R CF6 | WACC Explained for Beginners
CE9HnV3b_jY 588 R FS1,FS2,FS4,FS5 | The 3 Financial Statements: How They Connect
0-9fGLgl20k 275 R FS11,EQ10 | DuPont Analysis: The 3-Factor ROE Formula
F9cHDhEq6sY 588 R FS12,EQ8 | Build an Income Statement in 10 Minutes
1LNgRcjY_lo 341 R EQ3 | What Is the Bid-Ask Spread? Order Book and Trading Impact
xvXeCtxG_oc 0 R EQ4 | How to Calculate Total Return on Stock
OuBTH0t-KfQ 449 R EQ5 | How to Value a Stock: Intrinsic Value Explained
i48Nyr4uXdY 505 R EQ6 | Dividend Discount Model: A Thorough Introduction
2oUFRcMcVaQ 3300 R EQ6 | CFA Equity Valuation: Dividend Discount Models, Live Problem Solving
_NkXJSa3h6k 200 R EQ7 | P/E Ratio Explained
NMvh443VnfM 195 R EQ7 | P/B Ratio Explained
uNKQpVAhXD4 205 R EQ7 | P/S Ratio Explained
xmtmrepo8yE 363 R EQ8,EQ11 | Scenario Analysis: Base, Bull and Bear
iwUB0v77O60 358 R EQ8 | Sensitivity Analysis: Which Number Matters Most?
XIXd7pUt4cg 481 R EQ12,PC2 | CAPM and the Security Market Line
KWBkKf97PDg 347 R FI2 | How to Create a Loan Amortization Table in Excel
6g-wdTg80_c 288 R FI6 | Clean Price vs Dirty Price of a Bond
HntTZ6MC_xk 485 R FI7 | Z-Spread and G-Spread Explained in Excel
ZOBeh-utLTE 504 R FI9,DE5 | Spot Rates, Forward Rates and Discount Factors
jK27dYEu4F0 412 R FI9 | Bootstrapping Spot Rates From the Par Curve
fU7NnRW66vw 307 R FI10 | Bond Duration Explained Simply in 5 Minutes
9GOfBq5Go9U 558 R FI11 | Bond Duration and Bond Convexity Explained
2tXjJR1W0YU 548 R FI11,FI13 | Macaulay, Modified and Effective Duration in Excel
MzJihqG2DEA 663 R FI12 | Calculate Bond Convexity and Duration in Excel
OKKHpOt3PYI 278 R FI13 | Key Rate Duration and Key Rate Shifts Explained
otZ2C2KjdVM 370 R FI14 | Probability of Default and Loss Given Default Explained
rraOrWTFOAg 413 R FI16 | Debt Service Coverage Ratio (DSCR)
hIMN13VDPBg 734 R FI19 | How to Build a Mortgage Tracker in Excel (With Prepayments)
KbtjRtbdlhU 211 R DE1,DE2 | Forward Contracts Explained in 3 Minutes
0hXtebiJu3U 900 R DE2 | Call and Put Options: The Ultimate Guide
Inu4g2KVMjw 615 R DE2 | Futures and Forwards Explained
60pfiFOQb-k 589 R DE2,FI14 | Credit Default Swaps (CDS) Explained
0r5IECxiUp4 345 R DE6,DE1 | Futures Contracts: A Complete Beginner's Guide
FUuBdRN_-fc 399 R DE3 | Basis Risk Explained Simply
eOvxBHfFn5o 498 R DE4,DE6 | Futures Pricing and Valuation Simplified
84cAYbBPus4 571 R DE5 | Forward Contracts: How to Value Them
XMJ6eThiUlw 547 R DE5 | Forward Rate Agreements: How to Calculate an FRA's Value
ePF7q5gp_9M 373 R DE8 | Intrinsic vs Extrinsic Value With Examples
Bgx523Oo_gk 6988 R DE10 | CFA Derivatives: Live Problem Solving
HdIb9jVwonI 563 R DE9 | Put-Call Parity Explained Using Excel
AukJ1gDeErw 900 R DE10 | What Is the Binomial Option Pricing Model?
CUjnjXzhdUQ 299 R AL4 | Cap Rate in Commercial Real Estate Explained
gQZtOFsCc8Q 554 R AL6 | Long/Short Portfolios and Market Neutral Strategies
UbryvB60Tuc 591 R AL6 | The Hedge Fund That Nearly Froze the Financial System: LTCM
pwyR9uAM0iU 785 R PC2,PC1 | Efficient Frontier and Portfolio Optimization
WEAACgD-eME 372 R PC4 | Portfolio Rebalancing Explained
3BJpm7EDhPA 3663 U ET10 | Cracking CFA Ethics: Level I Case Study Live Lab`;

const BY = { R: RO, U: "UWorld Finance" };
export const VIDEOS = {};
const add = (m, v) => (VIDEOS[m] ||= []).push(v);

for (const l of F.trim().split("\n")) {
  const [m, id, sec, year, ...t] = l.split(" ");
  add(m, { id, sec: +sec, year: +year, by: "FinQuiz Pro", title: t.join(" ") || null, full: true });
}
for (const l of S.trim().split("\n")) {
  const [head, title] = l.split(" | ");
  const [id, sec, by, ms] = head.split(" ");
  for (const m of ms.split(",")) add(m, { id, sec: +sec, by: BY[by], title, full: by === "U" });
}

export const thumb = (id, big) => `https://i.ytimg.com/vi/${id}/${big ? "hq" : "mq"}default.jpg`;
export const VIDEO_COUNT = new Set(Object.values(VIDEOS).flatMap((l) => l.map((v) => v.id))).size;
