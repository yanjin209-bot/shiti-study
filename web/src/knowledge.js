import { types } from './core.js'

// Field order: topic in the paper, exam cue, worked step, common mistake.
const ode = String.raw`
#概念与初值|先读阶数和系数，再看题目问的是存在区间还是近似解。
方程阶数与任意常数|找最高阶导数。在常规区间，$n$ 阶线性方程的通解含 $n$ 个独立常数。|$y'''-x^2y''-x^5=1$ 是三阶，任意常数有 3 个。|$(y')^3$ 只求导一次，幂次不计入阶数。
线性与非线性的判别|把未知函数及各阶导数当作变量。它们只能一次出现，不能相乘，系数只能依赖自变量。|$xyy''+x(y')^3-y^4y'=0$ 中，$yy''$ 和 $(y')^3$ 都破坏线性。|最高阶导数是一次，仍可能是非线性方程。
常系数齐次线性方程的判别|整理成 $a_n y^{(n)}+\cdots+a_0y=f(x)$。所有 $a_i$ 为常数且 $f\equiv0$ 才符合。|$y''-2y=0$ 符合。$y''-2y'+1=0$ 移项后右端为 $-1$，属于非齐次。|先移走与未知函数无关的项，再看右端。
解的存在区间|矩形半宽 $a$、半高 $b$，取 $M=\max\lvert f(x,y)\rvert$。当 $M>0$ 时，定理保证 $h=\min(a,b/M)$。|A 卷取 $a=b=1,M=2$，得 $h=1/2$。B 卷取 $a=b=2,M=2$，得 $h=1$。|这里求的是能保证存在的区间，未必是最大存在区间。
皮卡逐次逼近|取 $y_0(x)=\eta$，反复代入 $y_{k+1}(x)=\eta+\int_{x_0}^x f(s,y_k(s))\,ds$。|$y'=x^2+y^2,\ y(0)=0$ 时，$y_1=x^3/3$，$y_2=x^3/3+x^7/63$。|二次近似指迭代两次。C 卷的积分下限是 1。
#一阶方程|先看能否分离变量、整理成线性方程，或识别出一个可整体替换的式子。
一阶方程的类型判别|$y'=F(y/x)$ 是一阶齐次型。$y'+P(x)y=Q(x)y^n$ 且 $n\ne0,1$ 是伯努利型。|$y'-6y/x=-xy^2$ 中 $n=2$，令 $u=1/y$，化为 $u'+6u/x=x$。|换元除以 $y$ 前，单独检查 $y=0$。一阶齐次型和齐次线性是两种判定。
可分离变量方程|$y'=g(x)h(y)$ 时，先找 $h(y)=0$ 的常值解，再积分 $\int dy/h(y)=\int g(x)\,dx$。|$y'=-x/y$ 得 $x^2+y^2=C$。B 卷的 $x^2+(y')^2=1$ 要先写 $y'=\pm\sqrt{1-x^2}$。|保留正负分支，检查分母和根号的定义域。
一阶线性方程|先化为 $y'+Py=Q$。取 $\mu=e^{\int P\,dx}$，则 $(\mu y)'=\mu Q$。|$y'-y=(x+1)e^x$，乘 $e^{-x}$ 得 $(e^{-x}y)'=x+1$，所以 $y=e^x(x^2/2+x+C)$。|积分完要除回积分因子。
一阶方程的换元法|只出现 $y/x$ 时设 $y=xu$。若右端只含 $x+y$，设 $u=x+y$。|$y'=(x+y)^2$ 化成 $u'=1+u^2$，积分得 $y=\tan(x+C)-x$。|前一种换元有 $y'=u+xu'$，后一种有 $u'=1+y'$。
积分因子的判定|候选因子 $\mu$ 同时乘进 $M\,dx+N\,dy=0$，再验 $(\mu M)_y=(\mu N)_x$。|对 $y\,dx+(y-x)\,dy=0$，取 $\mu=1/y^2$，两边偏导同为 $-1/y^2$。|在 $y\ne0$ 的区域检验，不能漏掉因子的导数。
恰当方程与势函数|先验 $M_y=N_x$。在单连通域上，令 $F=\int M\,dx+g(y)$，由 $F_y=N$ 补齐 $g$，最后写 $F=C$。|$M=x^2+y,N=x-2y$，有 $g'=-2y$，故 $x^3/3+xy-y^2=C$。|混合项只积分一次。别把 $g(y)$ 写成常数。
#高阶方程求解|缺项先降阶。常系数先列特征方程。幂次和导数阶数配对时，考虑欧拉方程。
缺自变量的降阶法|方程不显含 $t$ 时，在 $x$ 可作自变量的区间设 $x'=p(x)$，则 $x''=p\,dp/dx$。|$xx''-(x')^2=0$ 化为 $xp\,dp/dx-p^2=0$。非零分支有 $p=Cx$。|除以 $p$ 前检查 $p=0$ 的常值解。
高阶方程降阶|优先凑导数。若只含 $x'',x'''$，令 $v=x''$，解出后再积分两次。|A 卷用 $(xx')'=0$ 得 $x^2=C_1t+C_2$。C 卷用 $(v/t)'=0$ 得 $x=C_1t^3+C_2t+C_3$。|还原时每积分一次都补一个常数，含 $1/t$ 时分区间。
常系数齐次方程的通解|实根 $r$ 给 $e^{rt}$，重根依次补乘 $t,t^2,\ldots$。复根 $\alpha\pm i\beta$ 给 $e^{\alpha t}(C_1\cos\beta t+C_2\sin\beta t)$。|$r^3+1=0$ 的根是 $-1$ 和 $1/2\pm i\sqrt3/2$。后两项都要乘 $e^{t/2}$。|检查任意常数个数。二重根需要两个不同的解。
非齐次方程的待定系数法|先写齐次通解。按右端选试探式，若对应特征根重数为 $k$，整体补乘 $t^k$。最后加上特解。|$P(r)=(r-3)(r+1)$，右端 $e^{-t}$ 与单根重合，试 $ate^{-t}$，代入得 $a=-1/4$。|三角项要配齐正弦、余弦。多项式要从最高次写到常数项。
欧拉方程的通解|$x^2y''+axy'+by=0$ 的指标方程是 $r(r-1)+ar+b=0$。也可令 $s=\ln\lvert x\rvert$。|A、B 卷重根 $1$ 给 $y=x(C_1+C_2\ln\lvert x\rvert)$。C 卷根 $-1\pm2i$，三角函数的角为 $2\ln\lvert x\rvert$。|重根补对数因子。解的区间不能跨过 $x=0$。
#线性解的结构|区分通解的任意常数个数、齐次解空间维数和非齐次方程的最大无关解个数。
函数组线性相关性|若常系数组合恒为零只能推出全部系数为零，则函数组线性无关。|$\cos^2t=1-\sin^2t$，两函数相关。$1,t,\ldots,t^{n-1}$ 由多项式恒等定理知线性无关。|要在整个区间恒等，不能只比较某一点。
伏朗斯基行列式|两个函数的行列式为 $W=uv'-u'v$。某一点 $W\ne0$ 即能证明线性无关。|$u=e^t,v=e^{-t}$，所以 $W=e^t(-e^{-t})-e^te^{-t}=-2$。|一般函数在某一点 $W=0$ 不能推出相关。交换列会变号。
线性方程的无关解个数|正规 $n$ 阶齐次线性方程有 $n$ 个基本解。右端不恒为零时，非齐次方程最多有 $n+1$ 个线性无关解。|三阶非齐次方程取特解 $p$，再取 $p+u_1,p+u_2,p+u_3$，四个线性无关。|非齐次通解仍只有 $n$ 个独立常数。多出的方向来自特解。
已知独立解降阶|已知非零解 $y_1$，在 $y_1\ne0$ 的区间令 $y=y_1u$。零阶项消去后设 $v=u'$，可降一阶。|若另有无关解 $y_2$，则 $(y_2/y_1)'$ 给降阶方程一个非平凡解，可以再降一阶。|已知两个无关解，降低 2 阶，剩下 $n-2$ 阶。注意题目问哪一个。
#矩阵与基解矩阵|算矩阵指数先拆出标量部分。验证基解矩阵时，既要验证每列是解，又要验证可逆。
矩阵的特征值|列 $\det(\lambda I-A)=0$。二阶矩阵可用 $\lambda^2-\operatorname{tr}(A)\lambda+\det A=0$。|A 卷得 $(\lambda-3)^2=0$。C 卷得 $(\lambda-3)^2+25=0$，根为 $3\pm5i$。|行列式要减去两个非对角元的乘积，注意负号。
矩阵指数的乘法性质|若 $AB=BA$，就有 $e^{A+B}=e^Ae^B$。题目说对所有方阵成立时，找不交换的反例。|取 $A=\begin{bmatrix}0&1\\0&0\end{bmatrix},B=A^T$。乘积的对角元为 $2,1$，而和的指数对角元均为 $\cosh1$。|仅指出不交换还不够。反例要展示两边结果确实不同。
若尔当块的矩阵指数|若 $A=\lambda I+N$ 且 $N^m=0$，则 $e^{At}=e^{\lambda t}\sum_{k=0}^{m-1}t^kN^k/k!$。|二阶块保留 $I+tN$。三阶块多出 $t^2N^2/2$，对应右上角的 $t^2/2$。|代 $t=0$ 应得到 $I$，再验导数在零点等于 $A$。
基解矩阵的判定|对 $X'=A(t)X$，先验 $\Phi'=A\Phi$，再验 $\det\Phi(t_0)\ne0$，其中 $t_0$ 在所给区间内。|B 卷的 $\Phi=\operatorname{diag}(e^{2t},e^{5t})$ 满足方程，且行列式为 $e^{7t}$。|仅逐列代入无法证明各列线性无关。
基解矩阵之间的关系|同一系统的基解矩阵满足 $\Psi=\Phi C$。令 $C(t)=\Phi^{-1}\Psi$，求导得 $\Phi C'=0$，故 $C$ 是可逆常矩阵。|B 卷把常矩阵写在左边，判错。C 卷要证明右乘，最后用 $C=\Phi(t_0)^{-1}\Psi(t_0)$ 说明可逆。|每一列解都是原来各列的常系数组合，所以常矩阵在右边。
#初值系统与伴随方程|把高阶初值依次排成列向量。非齐次系统找特解，伴随问题则观察内积的导数。
高阶初值问题化为一阶系统|设 $u=(x,x',\ldots,x^{(n-1)})^T$。前 $n-1$ 行逐级相接，末行由原式解出最高阶导数。|$x^{(4)}+x=te^t$ 给出 $u_1'=u_2,u_2'=u_3,u_3'=u_4,u_4'=te^t-u_1$，$u(0)=(1,-1,2,0)^T$。|初值点和向量顺序都要保留。A 卷初值点是 $t=1$。
常数变易公式|设 $\Phi$ 为对应齐次系统的基解矩阵。在 $x'=Ax+f$ 中令 $x=\Phi u$，得到 $u'=\Phi^{-1}f$。|若 $x(t_0)=\eta$，则 $x(t)=\Phi(t)\left[\Phi(t_0)^{-1}\eta+\int_{t_0}^t\Phi(s)^{-1}f(s)\,ds\right]$。|一般不能直接设 $\Phi(t_0)=I$。把初值代回检查一次。
非齐次线性系统的初值问题|上三角系统从最后一行向前求解。若对角元均为 $\lambda$，可令 $x=e^{\lambda t}u$。|B 卷有 $u_2'=1,u_1'=u_2$，由初值得 $u_2=t-1,u_1=1-t+t^2/2$，最后乘回 $e^{2t}$。|第一行包含第二个分量，不能把两个方程完全分开解。
伴随系统的不变量|遇到 $x'=Ax,\ y'=-A^Ty$，要证明内积不变，直接对 $y^Tx$ 求导。|$(y^Tx)'=(-A^Ty)^Tx+y^TAx=-y^TAx+y^TAx=0$，故内积在整个区间为常数。|转置要反序，$(A^Ty)^T=y^TA$。结论是常数，不一定是零。
`
export const chapters = []
for (const row of ode.trim().split('\n')) {
  if (row.startsWith('#')) {
    const [title, intro] = row.slice(1).split('|')
    chapters.push({ title, intro, items: [] })
  } else {
    const [name, rule, example, pitfall] = row.split('|')
    chapters.at(-1).items.push({ name, rule, example, pitfall })
  }
}
const topicName = (q) => q.topic.replace(/^判断题\s*·\s*/, '').trim()
export function buildMap(course, groups) {
  const nodes = new Map()
  for (const p of course.papers)
    for (const q of p.qs) {
      if (q.pending) continue
      const name = topicName(q)
      if (!nodes.has(name))
        nodes.set(name, {
          name,
          groups: [],
          papers: new Set(),
          sources: [],
          rule: q.method,
          pitfall: q.trap,
        })
      const node = nodes.get(name)
      node.sources.push({ q, paper: p.label, files: p.files })
      node.papers.add(p.label)
    }
  for (const g of groups) nodes.get(topicName(g))?.groups.push(g)
  const branches = []
  const isODE = /常微分|普通微分方程|\bODE\b/i.test(course.name)
  if (isODE)
    for (const [index, ch] of chapters.entries()) {
      const items = []
      for (const item of ch.items) {
        if (!nodes.has(item.name)) continue
        items.push({ ...nodes.get(item.name), ...item })
        nodes.delete(item.name)
      }
      if (items.length) branches.push({ ...ch, index, items })
    }
  for (const [index, type] of types.entries()) {
    const items = [...nodes.values()].filter(
      (n) => n.sources[0].q.type === index,
    )
    if (items.length)
      branches.push({
        title: (branches.length && isODE ? '补充 · ' : '') + type,
        items,
        index: (isODE ? chapters.length : 0) + index,
      })
  }
  return branches
}
export const finished = (n) =>
  n.groups.length > 0 && n.groups.every((g) => g.done)
export const colors = [
  '#8ac8ff',
  '#67e0c2',
  '#ffbd88',
  '#c5adff',
  '#f59eb8',
  '#92d8f1',
]
