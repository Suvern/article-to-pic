# React 19 正式发布了，还不快用起来！

> 作者：中路法师王昭君 · 2024-12-06 · 掘金

## 引言

就在昨天（2024.12.5），React 团队在 react.dev 上发表了帖子，React 19 正式进入了 stable 状态。React 团队介绍了一些新的特性和 Breaking Changes，并提供了升级指南。

## 新特性

### 修改状态的"新姿势"

官方用例里，提供了一个接口请求的异步更新状态的 Demo。在组件 UpdateName 中，handleSubmit 中会请求接口，同时把状态设置为 pending，如果接口请求错误则展示 error。于是这里分别使用了 3 个 `useState` 去创建了 3 个状态，用于表示数据、错误和加载状态（isPending）。

#### useTransition

React 19 提供了一个新的 Hooks：`useTransition`。使用 `useTransition` 可以以更少的代码实现这个结合异步操作并更新状态的能力。`useTransition` 调用后会返回一个数组，数组的第一个变量表示当前的 pending 状态，第二个变量 startTransition 为一个函数。调用这个函数并传入一个异步的函数（包括网络请求等耗时的异步动作），isPending 则会被自动设置为 true，在函数结束后被设置回 false。

#### useActionState

使用 `useActionState`，传入一个异步函数，hook 将返回 3 个变量，表示 error，action 和 pending 状态。结合这两个 hooks，基本就可以告别一些类似 useRequest 或自己封装的请求 hooks 了。

### 异步资源和懒加载的"新姿势"

#### use 关键字

在之前的提案中，React 官方就已经公布了 "use" 关键字，用于处理异步资源和状态。`use` 支持传入一个 Promise，并返回被 Promise 包裹的类型 T，可以将异步状态在组件返回内转化为同步数据进行渲染，同时组件也会因为使用了 use 而被"传染上"异步特性，在使用此组件时，需要用 Suspense 标签包裹。

use 不仅可以用来处理异步资源，还可以用来读取 Context。不同于 `useContext` hook，use 关键字支持在条件分支中被使用，这也弥补了很多 hooks 的使用缺陷。

#### 预加载资源

react-dom 提供了 `prefetchDNS`、`preconnect`、`preload`、`preinit` 等 API，用于在某个时机预加载异步资源。

### Form 操作

React 19 提供了对于 form 标签的一些支持。`react-dom` 包导出了一个新的 Hook `useFormStatus`，用于在被 form 标签包裹的子组件访问整个表单的状态。这样对于复杂表单，不需要引入 Antd 等组件库也能很方便的处理状态了。

### 其他特性

#### Ref

React 19 中支持将 ref 在 props 中传递，因此你不必再使用 `forwardRef` 了。另外，在使用回调的方式获取 ref 时，支持通过返回值"清理副作用"，其用法类似 `useEffect` 的返回值。

#### Context

Context 可以直接作为一个标签使用了，无需再使用 `<Context.Provider` 的方式。

## 实战

上面介绍了诸多理论性的东西，想要熟练使用这些特性，还需要亲身实践才行。使用 `create-next-app` 来新建一个 React 19 项目。React 官方已经逐渐废弃了 cra（create-react-app），在新的示例中都使用 create-next-app。

## 总结

相比 React 18 发布时，推出了 Concurrent Mode 并大改架构，React 19 更像是一次小的、对于使用体验的升级。如果你的项目已经在生产环境接入了18，那么不妨试试19。当然在迁移过程中，还是需要注意阅读官方文档，避免 Breaking Change 带来的线上问题。
