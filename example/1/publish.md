# 发布文案包 — React 19 新特性速览

## 标题候选（3 个，≤ 20 字）

1. React 19 改了啥？6 张图速查
2. 少写 3 个 useState，React 19 省事多了
3. 升级 React 19 前，先看这 6 处变化

## 正文文案（可直接复制发布）

相比 React 18 推出并发模式大改底层架构，React 19 的重点放在日常写代码顺手、少写样板代码上。我把最常碰到的 6 处改动整理成了这组速查卡。

变化最明显的是异步提交。以前写个更新接口，常常要手动维护 data、error、isPending 三个 useState，还得自己在 try/catch 里切状态；现在用 useTransition 或 useActionState 就能自动托管 loading 和错误态。

另外，use 关键字可以直接在 if 分支里读取 Context，弥补了传统 Hook 的调用限制；传给它 Promise 时组件会挂起，外面包一层 Suspense 兜底就行。日常写法上，ref 终于能当普通 prop 直传，不用到处套 forwardRef；Context 也能直接当标签写，省掉 .Provider。表单状态读取 useFormStatus 和 4 个资源预加载 API 也都内置到了 react-dom 里。

项目已经在跑 React 18 的话，升级前记得先对照官方 Breaking Changes 逐项核对，再按模块试点。新开体验项目可以直接用官方推荐的 create-next-app。

## 话题 Tag（6 个）

#前端 #前端开发 #React #React19 #前端工程 #技术干货
