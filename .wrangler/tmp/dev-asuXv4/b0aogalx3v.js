var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// .wrangler/tmp/pages-7XzgjV/functionsWorker-0.7208278169649.mjs
import { Writable } from "node:stream";
import { EventEmitter } from "node:events";
var __defProp2 = Object.defineProperty;
var __name2 = /* @__PURE__ */ __name((target, value) => __defProp2(target, "name", { value, configurable: true }), "__name");
// @__NO_SIDE_EFFECTS__
function createNotImplementedError(name) {
  return new Error(`[unenv] ${name} is not implemented yet!`);
}
__name(createNotImplementedError, "createNotImplementedError");
__name2(createNotImplementedError, "createNotImplementedError");
// @__NO_SIDE_EFFECTS__
function notImplemented(name) {
  const fn = /* @__PURE__ */ __name2(() => {
    throw /* @__PURE__ */ createNotImplementedError(name);
  }, "fn");
  return Object.assign(fn, { __unenv__: true });
}
__name(notImplemented, "notImplemented");
__name2(notImplemented, "notImplemented");
// @__NO_SIDE_EFFECTS__
function notImplementedClass(name) {
  return class {
    __unenv__ = true;
    constructor() {
      throw new Error(`[unenv] ${name} is not implemented yet!`);
    }
  };
}
__name(notImplementedClass, "notImplementedClass");
__name2(notImplementedClass, "notImplementedClass");
var _timeOrigin = globalThis.performance?.timeOrigin ?? Date.now();
var _performanceNow = globalThis.performance?.now ? globalThis.performance.now.bind(globalThis.performance) : () => Date.now() - _timeOrigin;
var nodeTiming = {
  name: "node",
  entryType: "node",
  startTime: 0,
  duration: 0,
  nodeStart: 0,
  v8Start: 0,
  bootstrapComplete: 0,
  environment: 0,
  loopStart: 0,
  loopExit: 0,
  idleTime: 0,
  uvMetricsInfo: {
    loopCount: 0,
    events: 0,
    eventsWaiting: 0
  },
  detail: void 0,
  toJSON() {
    return this;
  }
};
var PerformanceEntry = class {
  static {
    __name(this, "PerformanceEntry");
  }
  static {
    __name2(this, "PerformanceEntry");
  }
  __unenv__ = true;
  detail;
  entryType = "event";
  name;
  startTime;
  constructor(name, options) {
    this.name = name;
    this.startTime = options?.startTime || _performanceNow();
    this.detail = options?.detail;
  }
  get duration() {
    return _performanceNow() - this.startTime;
  }
  toJSON() {
    return {
      name: this.name,
      entryType: this.entryType,
      startTime: this.startTime,
      duration: this.duration,
      detail: this.detail
    };
  }
};
var PerformanceMark = class PerformanceMark2 extends PerformanceEntry {
  static {
    __name(this, "PerformanceMark2");
  }
  static {
    __name2(this, "PerformanceMark");
  }
  entryType = "mark";
  constructor() {
    super(...arguments);
  }
  get duration() {
    return 0;
  }
};
var PerformanceMeasure = class extends PerformanceEntry {
  static {
    __name(this, "PerformanceMeasure");
  }
  static {
    __name2(this, "PerformanceMeasure");
  }
  entryType = "measure";
};
var PerformanceResourceTiming = class extends PerformanceEntry {
  static {
    __name(this, "PerformanceResourceTiming");
  }
  static {
    __name2(this, "PerformanceResourceTiming");
  }
  entryType = "resource";
  serverTiming = [];
  connectEnd = 0;
  connectStart = 0;
  decodedBodySize = 0;
  domainLookupEnd = 0;
  domainLookupStart = 0;
  encodedBodySize = 0;
  fetchStart = 0;
  initiatorType = "";
  name = "";
  nextHopProtocol = "";
  redirectEnd = 0;
  redirectStart = 0;
  requestStart = 0;
  responseEnd = 0;
  responseStart = 0;
  secureConnectionStart = 0;
  startTime = 0;
  transferSize = 0;
  workerStart = 0;
  responseStatus = 0;
};
var PerformanceObserverEntryList = class {
  static {
    __name(this, "PerformanceObserverEntryList");
  }
  static {
    __name2(this, "PerformanceObserverEntryList");
  }
  __unenv__ = true;
  getEntries() {
    return [];
  }
  getEntriesByName(_name, _type) {
    return [];
  }
  getEntriesByType(type) {
    return [];
  }
};
var Performance = class {
  static {
    __name(this, "Performance");
  }
  static {
    __name2(this, "Performance");
  }
  __unenv__ = true;
  timeOrigin = _timeOrigin;
  eventCounts = /* @__PURE__ */ new Map();
  _entries = [];
  _resourceTimingBufferSize = 0;
  navigation = void 0;
  timing = void 0;
  timerify(_fn, _options) {
    throw /* @__PURE__ */ createNotImplementedError("Performance.timerify");
  }
  get nodeTiming() {
    return nodeTiming;
  }
  eventLoopUtilization() {
    return {};
  }
  markResourceTiming() {
    return new PerformanceResourceTiming("");
  }
  onresourcetimingbufferfull = null;
  now() {
    if (this.timeOrigin === _timeOrigin) {
      return _performanceNow();
    }
    return Date.now() - this.timeOrigin;
  }
  clearMarks(markName) {
    this._entries = markName ? this._entries.filter((e) => e.name !== markName) : this._entries.filter((e) => e.entryType !== "mark");
  }
  clearMeasures(measureName) {
    this._entries = measureName ? this._entries.filter((e) => e.name !== measureName) : this._entries.filter((e) => e.entryType !== "measure");
  }
  clearResourceTimings() {
    this._entries = this._entries.filter((e) => e.entryType !== "resource" || e.entryType !== "navigation");
  }
  getEntries() {
    return this._entries;
  }
  getEntriesByName(name, type) {
    return this._entries.filter((e) => e.name === name && (!type || e.entryType === type));
  }
  getEntriesByType(type) {
    return this._entries.filter((e) => e.entryType === type);
  }
  mark(name, options) {
    const entry = new PerformanceMark(name, options);
    this._entries.push(entry);
    return entry;
  }
  measure(measureName, startOrMeasureOptions, endMark) {
    let start;
    let end;
    if (typeof startOrMeasureOptions === "string") {
      start = this.getEntriesByName(startOrMeasureOptions, "mark")[0]?.startTime;
      end = this.getEntriesByName(endMark, "mark")[0]?.startTime;
    } else {
      start = Number.parseFloat(startOrMeasureOptions?.start) || this.now();
      end = Number.parseFloat(startOrMeasureOptions?.end) || this.now();
    }
    const entry = new PerformanceMeasure(measureName, {
      startTime: start,
      detail: {
        start,
        end
      }
    });
    this._entries.push(entry);
    return entry;
  }
  setResourceTimingBufferSize(maxSize) {
    this._resourceTimingBufferSize = maxSize;
  }
  addEventListener(type, listener, options) {
    throw /* @__PURE__ */ createNotImplementedError("Performance.addEventListener");
  }
  removeEventListener(type, listener, options) {
    throw /* @__PURE__ */ createNotImplementedError("Performance.removeEventListener");
  }
  dispatchEvent(event) {
    throw /* @__PURE__ */ createNotImplementedError("Performance.dispatchEvent");
  }
  toJSON() {
    return this;
  }
};
var PerformanceObserver = class {
  static {
    __name(this, "PerformanceObserver");
  }
  static {
    __name2(this, "PerformanceObserver");
  }
  __unenv__ = true;
  static supportedEntryTypes = [];
  _callback = null;
  constructor(callback) {
    this._callback = callback;
  }
  takeRecords() {
    return [];
  }
  disconnect() {
    throw /* @__PURE__ */ createNotImplementedError("PerformanceObserver.disconnect");
  }
  observe(options) {
    throw /* @__PURE__ */ createNotImplementedError("PerformanceObserver.observe");
  }
  bind(fn) {
    return fn;
  }
  runInAsyncScope(fn, thisArg, ...args) {
    return fn.call(thisArg, ...args);
  }
  asyncId() {
    return 0;
  }
  triggerAsyncId() {
    return 0;
  }
  emitDestroy() {
    return this;
  }
};
var performance = globalThis.performance && "addEventListener" in globalThis.performance ? globalThis.performance : new Performance();
if (!("__unenv__" in performance)) {
  const proto = Performance.prototype;
  for (const key of Object.getOwnPropertyNames(proto)) {
    if (key !== "constructor" && !(key in performance)) {
      const desc = Object.getOwnPropertyDescriptor(proto, key);
      if (desc) {
        Object.defineProperty(performance, key, desc);
      }
    }
  }
}
globalThis.performance = performance;
globalThis.Performance = Performance;
globalThis.PerformanceEntry = PerformanceEntry;
globalThis.PerformanceMark = PerformanceMark;
globalThis.PerformanceMeasure = PerformanceMeasure;
globalThis.PerformanceObserver = PerformanceObserver;
globalThis.PerformanceObserverEntryList = PerformanceObserverEntryList;
globalThis.PerformanceResourceTiming = PerformanceResourceTiming;
var noop_default = Object.assign(() => {
}, { __unenv__: true });
var _console = globalThis.console;
var _ignoreErrors = true;
var _stderr = new Writable();
var _stdout = new Writable();
var log = _console?.log ?? noop_default;
var info = _console?.info ?? log;
var trace = _console?.trace ?? info;
var debug = _console?.debug ?? log;
var table = _console?.table ?? log;
var error = _console?.error ?? log;
var warn = _console?.warn ?? error;
var createTask = _console?.createTask ?? /* @__PURE__ */ notImplemented("console.createTask");
var clear = _console?.clear ?? noop_default;
var count = _console?.count ?? noop_default;
var countReset = _console?.countReset ?? noop_default;
var dir = _console?.dir ?? noop_default;
var dirxml = _console?.dirxml ?? noop_default;
var group = _console?.group ?? noop_default;
var groupEnd = _console?.groupEnd ?? noop_default;
var groupCollapsed = _console?.groupCollapsed ?? noop_default;
var profile = _console?.profile ?? noop_default;
var profileEnd = _console?.profileEnd ?? noop_default;
var time = _console?.time ?? noop_default;
var timeEnd = _console?.timeEnd ?? noop_default;
var timeLog = _console?.timeLog ?? noop_default;
var timeStamp = _console?.timeStamp ?? noop_default;
var Console = _console?.Console ?? /* @__PURE__ */ notImplementedClass("console.Console");
var _times = /* @__PURE__ */ new Map();
var _stdoutErrorHandler = noop_default;
var _stderrErrorHandler = noop_default;
var workerdConsole = globalThis["console"];
var {
  assert,
  clear: clear2,
  // @ts-expect-error undocumented public API
  context,
  count: count2,
  countReset: countReset2,
  // @ts-expect-error undocumented public API
  createTask: createTask2,
  debug: debug2,
  dir: dir2,
  dirxml: dirxml2,
  error: error2,
  group: group2,
  groupCollapsed: groupCollapsed2,
  groupEnd: groupEnd2,
  info: info2,
  log: log2,
  profile: profile2,
  profileEnd: profileEnd2,
  table: table2,
  time: time2,
  timeEnd: timeEnd2,
  timeLog: timeLog2,
  timeStamp: timeStamp2,
  trace: trace2,
  warn: warn2
} = workerdConsole;
Object.assign(workerdConsole, {
  Console,
  _ignoreErrors,
  _stderr,
  _stderrErrorHandler,
  _stdout,
  _stdoutErrorHandler,
  _times
});
var console_default = workerdConsole;
globalThis.console = console_default;
var hrtime = /* @__PURE__ */ Object.assign(/* @__PURE__ */ __name2(/* @__PURE__ */ __name(function hrtime2(startTime) {
  const now = Date.now();
  const seconds = Math.trunc(now / 1e3);
  const nanos = now % 1e3 * 1e6;
  if (startTime) {
    let diffSeconds = seconds - startTime[0];
    let diffNanos = nanos - startTime[0];
    if (diffNanos < 0) {
      diffSeconds = diffSeconds - 1;
      diffNanos = 1e9 + diffNanos;
    }
    return [diffSeconds, diffNanos];
  }
  return [seconds, nanos];
}, "hrtime2"), "hrtime"), { bigint: /* @__PURE__ */ __name2(/* @__PURE__ */ __name(function bigint() {
  return BigInt(Date.now() * 1e6);
}, "bigint"), "bigint") });
var ReadStream = class {
  static {
    __name(this, "ReadStream");
  }
  static {
    __name2(this, "ReadStream");
  }
  fd;
  isRaw = false;
  isTTY = false;
  constructor(fd) {
    this.fd = fd;
  }
  setRawMode(mode) {
    this.isRaw = mode;
    return this;
  }
};
var WriteStream = class {
  static {
    __name(this, "WriteStream");
  }
  static {
    __name2(this, "WriteStream");
  }
  fd;
  columns = 80;
  rows = 24;
  isTTY = false;
  constructor(fd) {
    this.fd = fd;
  }
  clearLine(dir3, callback) {
    callback && callback();
    return false;
  }
  clearScreenDown(callback) {
    callback && callback();
    return false;
  }
  cursorTo(x, y, callback) {
    callback && typeof callback === "function" && callback();
    return false;
  }
  moveCursor(dx, dy, callback) {
    callback && callback();
    return false;
  }
  getColorDepth(env2) {
    return 1;
  }
  hasColors(count3, env2) {
    return false;
  }
  getWindowSize() {
    return [this.columns, this.rows];
  }
  write(str, encoding, cb) {
    if (str instanceof Uint8Array) {
      str = new TextDecoder().decode(str);
    }
    try {
      console.log(str);
    } catch {
    }
    cb && typeof cb === "function" && cb();
    return false;
  }
};
var NODE_VERSION = "22.14.0";
var Process = class _Process extends EventEmitter {
  static {
    __name(this, "_Process");
  }
  static {
    __name2(this, "Process");
  }
  env;
  hrtime;
  nextTick;
  constructor(impl) {
    super();
    this.env = impl.env;
    this.hrtime = impl.hrtime;
    this.nextTick = impl.nextTick;
    for (const prop of [...Object.getOwnPropertyNames(_Process.prototype), ...Object.getOwnPropertyNames(EventEmitter.prototype)]) {
      const value = this[prop];
      if (typeof value === "function") {
        this[prop] = value.bind(this);
      }
    }
  }
  // --- event emitter ---
  emitWarning(warning, type, code) {
    console.warn(`${code ? `[${code}] ` : ""}${type ? `${type}: ` : ""}${warning}`);
  }
  emit(...args) {
    return super.emit(...args);
  }
  listeners(eventName) {
    return super.listeners(eventName);
  }
  // --- stdio (lazy initializers) ---
  #stdin;
  #stdout;
  #stderr;
  get stdin() {
    return this.#stdin ??= new ReadStream(0);
  }
  get stdout() {
    return this.#stdout ??= new WriteStream(1);
  }
  get stderr() {
    return this.#stderr ??= new WriteStream(2);
  }
  // --- cwd ---
  #cwd = "/";
  chdir(cwd2) {
    this.#cwd = cwd2;
  }
  cwd() {
    return this.#cwd;
  }
  // --- dummy props and getters ---
  arch = "";
  platform = "";
  argv = [];
  argv0 = "";
  execArgv = [];
  execPath = "";
  title = "";
  pid = 200;
  ppid = 100;
  get version() {
    return `v${NODE_VERSION}`;
  }
  get versions() {
    return { node: NODE_VERSION };
  }
  get allowedNodeEnvironmentFlags() {
    return /* @__PURE__ */ new Set();
  }
  get sourceMapsEnabled() {
    return false;
  }
  get debugPort() {
    return 0;
  }
  get throwDeprecation() {
    return false;
  }
  get traceDeprecation() {
    return false;
  }
  get features() {
    return {};
  }
  get release() {
    return {};
  }
  get connected() {
    return false;
  }
  get config() {
    return {};
  }
  get moduleLoadList() {
    return [];
  }
  constrainedMemory() {
    return 0;
  }
  availableMemory() {
    return 0;
  }
  uptime() {
    return 0;
  }
  resourceUsage() {
    return {};
  }
  // --- noop methods ---
  ref() {
  }
  unref() {
  }
  // --- unimplemented methods ---
  umask() {
    throw /* @__PURE__ */ createNotImplementedError("process.umask");
  }
  getBuiltinModule() {
    return void 0;
  }
  getActiveResourcesInfo() {
    throw /* @__PURE__ */ createNotImplementedError("process.getActiveResourcesInfo");
  }
  exit() {
    throw /* @__PURE__ */ createNotImplementedError("process.exit");
  }
  reallyExit() {
    throw /* @__PURE__ */ createNotImplementedError("process.reallyExit");
  }
  kill() {
    throw /* @__PURE__ */ createNotImplementedError("process.kill");
  }
  abort() {
    throw /* @__PURE__ */ createNotImplementedError("process.abort");
  }
  dlopen() {
    throw /* @__PURE__ */ createNotImplementedError("process.dlopen");
  }
  setSourceMapsEnabled() {
    throw /* @__PURE__ */ createNotImplementedError("process.setSourceMapsEnabled");
  }
  loadEnvFile() {
    throw /* @__PURE__ */ createNotImplementedError("process.loadEnvFile");
  }
  disconnect() {
    throw /* @__PURE__ */ createNotImplementedError("process.disconnect");
  }
  cpuUsage() {
    throw /* @__PURE__ */ createNotImplementedError("process.cpuUsage");
  }
  setUncaughtExceptionCaptureCallback() {
    throw /* @__PURE__ */ createNotImplementedError("process.setUncaughtExceptionCaptureCallback");
  }
  hasUncaughtExceptionCaptureCallback() {
    throw /* @__PURE__ */ createNotImplementedError("process.hasUncaughtExceptionCaptureCallback");
  }
  initgroups() {
    throw /* @__PURE__ */ createNotImplementedError("process.initgroups");
  }
  openStdin() {
    throw /* @__PURE__ */ createNotImplementedError("process.openStdin");
  }
  assert() {
    throw /* @__PURE__ */ createNotImplementedError("process.assert");
  }
  binding() {
    throw /* @__PURE__ */ createNotImplementedError("process.binding");
  }
  // --- attached interfaces ---
  permission = { has: /* @__PURE__ */ notImplemented("process.permission.has") };
  report = {
    directory: "",
    filename: "",
    signal: "SIGUSR2",
    compact: false,
    reportOnFatalError: false,
    reportOnSignal: false,
    reportOnUncaughtException: false,
    getReport: /* @__PURE__ */ notImplemented("process.report.getReport"),
    writeReport: /* @__PURE__ */ notImplemented("process.report.writeReport")
  };
  finalization = {
    register: /* @__PURE__ */ notImplemented("process.finalization.register"),
    unregister: /* @__PURE__ */ notImplemented("process.finalization.unregister"),
    registerBeforeExit: /* @__PURE__ */ notImplemented("process.finalization.registerBeforeExit")
  };
  memoryUsage = Object.assign(() => ({
    arrayBuffers: 0,
    rss: 0,
    external: 0,
    heapTotal: 0,
    heapUsed: 0
  }), { rss: /* @__PURE__ */ __name2(() => 0, "rss") });
  // --- undefined props ---
  mainModule = void 0;
  domain = void 0;
  // optional
  send = void 0;
  exitCode = void 0;
  channel = void 0;
  getegid = void 0;
  geteuid = void 0;
  getgid = void 0;
  getgroups = void 0;
  getuid = void 0;
  setegid = void 0;
  seteuid = void 0;
  setgid = void 0;
  setgroups = void 0;
  setuid = void 0;
  // internals
  _events = void 0;
  _eventsCount = void 0;
  _exiting = void 0;
  _maxListeners = void 0;
  _debugEnd = void 0;
  _debugProcess = void 0;
  _fatalException = void 0;
  _getActiveHandles = void 0;
  _getActiveRequests = void 0;
  _kill = void 0;
  _preload_modules = void 0;
  _rawDebug = void 0;
  _startProfilerIdleNotifier = void 0;
  _stopProfilerIdleNotifier = void 0;
  _tickCallback = void 0;
  _disconnect = void 0;
  _handleQueue = void 0;
  _pendingMessage = void 0;
  _channel = void 0;
  _send = void 0;
  _linkedBinding = void 0;
};
var globalProcess = globalThis["process"];
var getBuiltinModule = globalProcess.getBuiltinModule;
var workerdProcess = getBuiltinModule("node:process");
var unenvProcess = new Process({
  env: globalProcess.env,
  hrtime,
  // `nextTick` is available from workerd process v1
  nextTick: workerdProcess.nextTick
});
var { exit, features, platform } = workerdProcess;
var {
  _channel,
  _debugEnd,
  _debugProcess,
  _disconnect,
  _events,
  _eventsCount,
  _exiting,
  _fatalException,
  _getActiveHandles,
  _getActiveRequests,
  _handleQueue,
  _kill,
  _linkedBinding,
  _maxListeners,
  _pendingMessage,
  _preload_modules,
  _rawDebug,
  _send,
  _startProfilerIdleNotifier,
  _stopProfilerIdleNotifier,
  _tickCallback,
  abort,
  addListener,
  allowedNodeEnvironmentFlags,
  arch,
  argv,
  argv0,
  assert: assert2,
  availableMemory,
  binding,
  channel,
  chdir,
  config,
  connected,
  constrainedMemory,
  cpuUsage,
  cwd,
  debugPort,
  disconnect,
  dlopen,
  domain,
  emit,
  emitWarning,
  env,
  eventNames,
  execArgv,
  execPath,
  exitCode,
  finalization,
  getActiveResourcesInfo,
  getegid,
  geteuid,
  getgid,
  getgroups,
  getMaxListeners,
  getuid,
  hasUncaughtExceptionCaptureCallback,
  hrtime: hrtime3,
  initgroups,
  kill,
  listenerCount,
  listeners,
  loadEnvFile,
  mainModule,
  memoryUsage,
  moduleLoadList,
  nextTick,
  off,
  on,
  once,
  openStdin,
  permission,
  pid,
  ppid,
  prependListener,
  prependOnceListener,
  rawListeners,
  reallyExit,
  ref,
  release,
  removeAllListeners,
  removeListener,
  report,
  resourceUsage,
  send,
  setegid,
  seteuid,
  setgid,
  setgroups,
  setMaxListeners,
  setSourceMapsEnabled,
  setuid,
  setUncaughtExceptionCaptureCallback,
  sourceMapsEnabled,
  stderr,
  stdin,
  stdout,
  throwDeprecation,
  title,
  traceDeprecation,
  umask,
  unref,
  uptime,
  version,
  versions
} = unenvProcess;
var _process = {
  abort,
  addListener,
  allowedNodeEnvironmentFlags,
  hasUncaughtExceptionCaptureCallback,
  setUncaughtExceptionCaptureCallback,
  loadEnvFile,
  sourceMapsEnabled,
  arch,
  argv,
  argv0,
  chdir,
  config,
  connected,
  constrainedMemory,
  availableMemory,
  cpuUsage,
  cwd,
  debugPort,
  dlopen,
  disconnect,
  emit,
  emitWarning,
  env,
  eventNames,
  execArgv,
  execPath,
  exit,
  finalization,
  features,
  getBuiltinModule,
  getActiveResourcesInfo,
  getMaxListeners,
  hrtime: hrtime3,
  kill,
  listeners,
  listenerCount,
  memoryUsage,
  nextTick,
  on,
  off,
  once,
  pid,
  platform,
  ppid,
  prependListener,
  prependOnceListener,
  rawListeners,
  release,
  removeAllListeners,
  removeListener,
  report,
  resourceUsage,
  setMaxListeners,
  setSourceMapsEnabled,
  stderr,
  stdin,
  stdout,
  title,
  throwDeprecation,
  traceDeprecation,
  umask,
  uptime,
  version,
  versions,
  // @ts-expect-error old API
  domain,
  initgroups,
  moduleLoadList,
  reallyExit,
  openStdin,
  assert: assert2,
  binding,
  send,
  exitCode,
  channel,
  getegid,
  geteuid,
  getgid,
  getgroups,
  getuid,
  setegid,
  seteuid,
  setgid,
  setgroups,
  setuid,
  permission,
  mainModule,
  _events,
  _eventsCount,
  _exiting,
  _maxListeners,
  _debugEnd,
  _debugProcess,
  _fatalException,
  _getActiveHandles,
  _getActiveRequests,
  _kill,
  _preload_modules,
  _rawDebug,
  _startProfilerIdleNotifier,
  _stopProfilerIdleNotifier,
  _tickCallback,
  _disconnect,
  _handleQueue,
  _pendingMessage,
  _channel,
  _send,
  _linkedBinding
};
var process_default = _process;
globalThis.process = process_default;
var ptBR = {
  comum: {
    e: "e",
    cancelar: "Cancelar",
    fechar: "Fechar",
    fecharJanela: "Fechar Janela",
    carregando: "Carregando...",
    buscando: "Buscando...",
    ok: "OK",
    remover: "Remover",
    excluir: "Excluir",
    carregar: "Carregar",
    limparTodas: "Limpar Todas",
    voltar: "Voltar",
    voltarAoMenu: "Voltar ao menu",
    aviso: "Aviso",
    nenhum: "Nenhum",
    ordinal: "{n}\xBA"
  },
  idioma: {
    titulo: "Idioma",
    grupo: "Idioma do site",
    nota: "Muda os textos da interface. O acervo de cifras continua como est\xE1."
  },
  melody: {
    toggle: "MELODIA",
    group: "Melodia vis\xEDvel",
    wordless: "Voz sem letra",
    drag: "Arraste para avan\xE7ar ou voltar a m\xFAsica",
    showVocal: "Voz",
    showGuitar: "Viol\xE3o",
    ocultarVoz: "Desativar a melodia da voz",
    ocultarViolao: "Desativar a melodia do viol\xE3o",
    ocultarTudo: "Desativar a melodia",
    empty: "Sem melodia neste trecho",
    automatic: "gerada automaticamente, pode ter erros",
    vocal: "Melodia vocal",
    instrumental: "Tablatura da melodia",
    position: "Corda {string}, casa {fret}",
    unavailable: "Nota fora do alcance desta afina\xE7\xE3o",
    do: "D\xF3",
    re: "R\xE9",
    mi: "Mi",
    fa: "F\xE1",
    sol: "Sol",
    la: "L\xE1",
    si: "Si"
  },
  notacao: {
    titulo: "Nota\xE7\xE3o",
    grupo: "Padr\xE3o de nota\xE7\xE3o",
    nota: "Muda s\xF3 como o acorde \xE9 escrito. As notas continuam as mesmas."
  },
  /** Nome de cada seção por extenso, para a app bar do celular e para os rótulos longos. */
  abas: {
    afinador: "Afinador",
    desktop: "Viola Libre",
    cifras: "Explore Cifras",
    minhascifras: "Minhas Cifras",
    chords: "Dicion\xE1rio de Acordes",
    train: "Treinos e Teoria",
    ear: "Tirando de Ouvido",
    favorites: "Meus Favoritos",
    preferencias: "Prefer\xEAncias",
    termos: "Termos de Uso",
    privacidade: "Pol\xEDtica de Privacidade",
    agradecimentos: "Agradecimentos"
  },
  /** Abreviação da faixa de abas e dos tiles do celular, onde falta largura. */
  abasCurtas: {
    cifras: "Cifras",
    minhascifras: "Minhas",
    chords: "Acordes",
    train: "Treinos",
    ear: "Ouvido",
    favorites: "Favoritos",
    preferencias: "Prefer\xEAncias",
    termos: "Termos",
    privacidade: "Privacidade",
    agradecimentos: "Cr\xE9ditos"
  },
  /*
   * Metadados de busca. Escritos para o buscador, não para a UI: o rótulo da aba diz
   * "Treinos e Teoria" porque é o que cabe na aba, mas ninguém digita isso no Google.
   * As descrições ficam na faixa de 120 a 160 caracteres, que é o que o Google mostra.
   */
  seo: {
    afinador: {
      title: "Afinador de instrumentos",
      description: "Afine as cordas do seu instrumento com o microfone e ou\xE7a o tom de refer\xEAncia."
    },
    desktop: {
      title: "Viola Libre",
      description: "Cifras, dicion\xE1rio de acordes e teoria musical para viola caipira, viol\xE3o e cavaquinho. Troque de afina\xE7\xE3o e veja os acordes no bra\xE7o. Livre, sem an\xFAncios."
    },
    chords: {
      title: "Dicion\xE1rio de Acordes: Viola Caipira, Viol\xE3o e Cavaquinho",
      description: "Monte qualquer acorde e veja as posi\xE7\xF5es no bra\xE7o do instrumento. Invers\xF5es, acordes com baixo invertido e troca de afina\xE7\xE3o (cebol\xE3o r\xE9, cebol\xE3o mi, rio abaixo)."
    },
    train: {
      title: "Treinos e Teoria Musical",
      description: "Treine escalas no bra\xE7o da viola caipira, estude intervalos e escalas duetadas. Ferramenta livre de teoria musical aplicada ao instrumento."
    },
    ear: {
      title: "Tirando de Ouvido: Sequenciador e Detector de Tom",
      description: "Monte a melodia nota a nota e descubra o tom da m\xFAsica. Ferramenta livre para tirar m\xFAsica de ouvido na viola caipira, viol\xE3o e cavaquinho."
    },
    favorites: {
      title: "Meus Favoritos",
      description: "As cifras e as posi\xE7\xF5es de acorde que voc\xEA guardou no Viola Libre."
    },
    termos: {
      title: "Termos de Uso",
      description: "Condi\xE7\xF5es de uso do Viola Libre e como solicitar remo\xE7\xE3o de conte\xFAdo."
    },
    privacidade: {
      title: "Pol\xEDtica de Privacidade",
      description: "Que dados existem, o que fica no seu aparelho e o que o servidor recebe. Sem cadastro, sem an\xFAncios e sem rastreador de audi\xEAncia."
    },
    agradecimentos: {
      title: "Agradecimentos",
      description: "Quem ajudou a construir o Viola Libre e os projetos livres que o sustentam."
    },
    minhascifras: {
      title: "Minhas Cifras",
      description: "Monte e edite o seu pr\xF3prio roteiro de acordes, guardado no seu navegador."
    },
    cifraNaoEncontrada: {
      title: "Cifra n\xE3o encontrada",
      description: "Esta cifra n\xE3o existe no acervo do Viola Libre."
    },
    preferencias: {
      title: "Prefer\xEAncias",
      description: "Instrumento, idioma, exibi\xE7\xE3o das cifras e autoriza\xE7\xE3o de servi\xE7os de terceiros. Tudo guardado s\xF3 neste navegador."
    }
  },
  // A API sai do ar por alguns minutos no backup diário do banco. É parada planejada, e o
  // site se recupera sozinho — o texto existe para que a espera não pareça defeito.
  manutencao: {
    titulo: "Manuten\xE7\xE3o r\xE1pida.",
    texto: "O servidor est\xE1 fazendo o backup di\xE1rio e volta em alguns minutos.",
    sozinho: "N\xE3o precisa recarregar: a p\xE1gina se atualiza sozinha quando voltar."
  },
  app: {
    telaInicial: "Tela inicial",
    pularConteudo: "Pular para o conte\xFAdo",
    navSecoes: "Se\xE7\xF5es do site",
    tituloJanela: "Viola Libre v1.1",
    abrirFavoritos: "Abrir Favoritos",
    sobre: "Sobre",
    sobreViolaLibre: "Sobre o Viola Libre",
    minimizarAria: "Minimizar {secao} para a \xE1rea de trabalho",
    minimizarDica: "Minimizar (fica na barra de tarefas)",
    fecharAria: "Fechar e voltar ao in\xEDcio",
    fecharDica: "Fechar (voltar ao in\xEDcio)"
  },
  filtros: {
    titulo: "Filtros de Busca",
    casaMinima: "Casa inicial m\xEDnima:",
    casaMinimaAtiva: "\u2265 {casa}\xAA casa",
    todasAsCasas: "Todas as casas (Canto/Nut)",
    casaOuAcima: "{casa}\xAA Casa ou acima",
    casaMedia: "5\xAA Casa ou acima (Posi\xE7\xF5es m\xE9dias)",
    casaAguda: "7\xAA Casa ou acima (Agudos)",
    dificuldade: "Dificuldade e Abafamento:",
    mostrarTodas: "Mostrar todas as posi\xE7\xF5es (com penalidade)",
    ocultarDificeis: "Ocultar posi\xE7\xF5es dif\xEDceis (abafamento interno)",
    notaAbafamento: "Acordes com cordas abafadas no meio s\xE3o penalizados e classificados como mais dif\xEDceis."
  },
  resultados: {
    cabecalho: "Instrumento: {instrumento} | Afina\xE7\xE3o: {afinacao}",
    acordeAtual: "Cordelete de Acorde: {acorde}",
    semTomTitulo: "Nenhum Tom Selecionado",
    semTomTexto: "<- Escolha um tom na barra lateral esquerda para exibir os acordes e as formas no bra\xE7o.",
    incompativelTitulo: "Forma Incompat\xEDvel",
    incompativelTexto: "Nenhuma posi\xE7\xE3o anat\xF4mica v\xE1lida foi encontrada para o acorde {acorde} com a afina\xE7\xE3o atual.",
    incompativelDica: "Tente alterar a afina\xE7\xE3o ou escolha outro tipo de acorde.",
    semResultadoTitulo: "Sem Resultados (Filtro Ativo)",
    semResultadoTexto: "Nenhuma posi\xE7\xE3o para o acorde {acorde} corresponde aos filtros de busca selecionados.",
    semResultadoDica: 'Tente diminuir a "Casa M\xEDnima" ou alterar o filtro de "Abafamento Interno".',
    carregarMais: "Carregar Mais ({quantidade} posi\xE7\xF5es ocultas)"
  },
  favoritas: {
    titulo: "Minhas Posi\xE7\xF5es Favoritadas ({quantidade})",
    vazio: "Nenhuma posi\xE7\xE3o favoritada. Clique no \xEDcone da estrela em qualquer diagrama acima para guardar a digita\xE7\xE3o aqui.",
    colunaAcorde: "Acorde",
    colunaInstrumento: "Instrumento",
    colunaAfinacao: "Afina\xE7\xE3o",
    colunaDigitacao: "Digita\xE7\xE3o (Cordas)",
    colunaAcoes: "A\xE7\xF5es",
    carregarDica: "Carregar no Localizador de Acordes"
  },
  minhaCifra: {
    titulo: "Minha Cifra (Roteiro de Acordes da M\xFAsica)",
    descricao: "Abaixo est\xE3o os acordes selecionados para a cifra desta m\xFAsica. Voc\xEA pode ver os diagramas, carregar no bra\xE7o ou exportar a digita\xE7\xE3o.",
    vazio: 'Nenhum acorde adicionado \xE0 cifra. V\xE1 na aba "Dicion\xE1rio de Acordes" e clique no \xEDcone do bloco de notas para salvar as posi\xE7\xF5es da m\xFAsica aqui!',
    carregarNoBraco: "Carregar no Bra\xE7o",
    contador: "Acordes na Cifra: {quantidade}",
    copiar: "Copiar Cifragem (Texto)",
    copiarDica: "Copiar acordes como texto",
    copiado: "Cifragem copiada para a \xE1rea de transfer\xEAncia:",
    limpar: "Limpar Cifra"
  },
  sobre: {
    titulo: "Sobre o Viola Libre",
    nome: "Viola Libre v1.1",
    subtitulo: "O Cifr\xE1rio Matem\xE1tico da M\xFAsica Tradicional",
    licenca: "Licen\xE7a: GNU AGPL-3.0 (copyleft)",
    calculoForte: "Diferente de sistemas engessados",
    calculo: ", o Viola Libre calcula as posi\xE7\xF5es das notas baseando-se em equa\xE7\xF5es e intervalos de semitons.",
    afinacao: "Isso permite trocar de afina\xE7\xE3o instantaneamente (ex: Cebol\xE3o R\xE9, Cebol\xE3o Mi, Rio Abaixo) ou alterar a nota individual de qualquer corda e recalcular tudo instantaneamente.",
    proposito: "O projeto homenageia a sonoridade caipira brasileira, e tem como objetivo dar acesso livre, sem an\xFAncios intrusivos e de maneira minimalista a estudantes e mestres do instrumento.",
    livreForte: "Software livre, e feito pra continuar livre.",
    livreTexto: "A licen\xE7a GNU AGPL-3.0 garante a qualquer pessoa o direito de usar, estudar, modificar e redistribuir o Viola Libre.",
    copyleft: "Em troca, ela cobra uma coisa: quem publicar uma vers\xE3o modificada tem que publicar o c\xF3digo junto, sob a mesma licen\xE7a, inclusive quem s\xF3 a colocar no ar como site, sem distribuir arquivo nenhum. \xC9 essa cl\xE1usula que impede uma plataforma fechada de pegar este trabalho, tranc\xE1-lo e cobrar por ele.",
    irParaPreferencias: "Abrir as Prefer\xEAncias (idioma, instrumento, exibi\xE7\xE3o)",
    linkLicenca: "GNU AGPL-3.0",
    codigoFonte: "C\xF3digo-fonte",
    javascript: "JavaScript deste site"
  },
  barraTarefas: {
    expandir: "Expandir barra de tarefas",
    recolher: "Recolher barra de tarefas",
    areaDeTrabalho: "\xC1rea de Trabalho",
    mostrarAreaDeTrabalho: "Mostrar \xE1rea de trabalho",
    restaurarJanela: "Restaurar janela",
    restaurarSecao: "Restaurar {secao}",
    favoritosContador: "Favoritos ({quantidade})",
    minhaCifraContador: "Minha Cifra ({quantidade})",
    editor: "\u{1F511} Editor",
    editorDica: "Acesso de Editor",
    horaDica: "Hora local do sistema"
  },
  wip: {
    tituloAba: "Esta aba est\xE1 em constru\xE7\xE3o!",
    tituloTiming: "O editor de timing est\xE1 em constru\xE7\xE3o!",
    textoTreinos: 'A aba "Treinos e Teoria" ainda est\xE1 em obras: d\xE1 para usar, mas vai mudar bastante e pode ter coisa incompleta.',
    textoEar: 'A funcionalidade de "Tirando de Ouvido" ainda est\xE1 sendo desenvolvida e por enquanto n\xE3o faz muito sentido. Estamos trabalhando para trazer algo legal aqui em breve.',
    textoMinhasCifras: 'A funcionalidade de "Minhas Cifras" ainda est\xE1 sendo desenvolvida e por enquanto n\xE3o faz muito sentido. Estamos trabalhando para trazer algo legal aqui em breve.',
    textoTiming: "O editor de timing ainda est\xE1 sendo desenvolvido e por enquanto n\xE3o faz muito sentido. Estamos trabalhando para trazer algo legal aqui em breve."
  },
  /*
   * Navegação do acervo: a barra de posição dentro de uma lista, a lista de músicas de um
   * artista e o destaque dos mais tocados.
   */
  /* O explorador de cifras: modos de busca, filtro por letra, gêneros e rankings. */
  explorador: {
    todas: "Todas",
    comecaCom: "Come\xE7a com: {letra}",
    todasAsLetras: "todas as letras",
    h1: "Cifras para viola caipira, viol\xE3o e cavaquinho",
    titulo: "Explorador de Cifras",
    seoTitle: "Cifras: Explore por Artista e M\xFAsica",
    seoDescription: "Acervo livre de cifras para viola caipira, viol\xE3o e cavaquinho. Busque por artista ou m\xFAsica e veja os acordes desenhados no bra\xE7o do instrumento.",
    modoArtistas: "Artistas",
    modoMusicas: "M\xFAsicas",
    modoPopulares: "Populares",
    modoGeneros: "G\xEAneros",
    rankingViews: "Mais vistas",
    rankingLikes: "Mais curtidas",
    buscarArtistaAria: "Buscar pelo nome do artista",
    buscarMusicaAria: "Buscar pelo nome da m\xFAsica",
    buscarArtistaPlaceholder: "Buscar pelo nome do artista...",
    buscarMusicaPlaceholder: "Buscar nome da m\xFAsica (m\xEDn. 2 letras)...",
    erroDeRede: "N\xE3o foi poss\xEDvel buscar agora. Verifique a conex\xE3o e tente de novo.",
    tentarDeNovo: "Tentar de novo",
    carregandoArtistas: "Carregando artistas...",
    carregandoMaisArtistas: "Carregando mais artistas...",
    carregandoMaisMusicas: "Carregando mais m\xFAsicas...",
    carregandoMais: "Carregando mais...",
    buscandoMusicas: "Buscando m\xFAsicas...",
    carregandoRanking: "Carregando ranking...",
    carregandoGeneros: "Carregando g\xEAneros...",
    carregandoArtistasDe: "Carregando artistas de {genero}...",
    digiteDoisCaracteres: "Digite pelo menos 2 caracteres para buscar m\xFAsicas em todo o banco.",
    nenhumArtista: 'Nenhum artista encontrado com "{termo}"',
    nenhumaMusica: 'Nenhuma m\xFAsica encontrada contendo "{termo}"',
    nenhumaNoRanking: "Nenhuma m\xFAsica encontrada no ranking.",
    nenhumGenero: "Nenhum g\xEAnero catalogado no momento.",
    maisBuscadas: "Mais buscadas",
    top50Views: "Top 50 Mais Visualizadas",
    top50Likes: "Top 50 Mais Curtidas",
    todosGeneros: "Todos os g\xEAneros",
    buscarGenero: "Buscar g\xEAnero...",
    nenhumGeneroCom: 'Nenhum g\xEAnero encontrado com "{termo}"',
    generoVazio: "Nenhum artista deste g\xEAnero no acervo ainda.",
    umArtista: "{n} artista",
    nArtistas: "{n} artistas",
    generosParecidos: "G\xEAneros parecidos",
    familias: {
      brasil: "Brasil",
      rock: "Rock e alternativo",
      metal: "Metal e punk",
      pop: "Pop, rap e pista",
      latina: "Am\xE9rica Latina e Espanha",
      raizes: "Ra\xEDzes e mundo",
      outros: "Outros"
    }
  },
  /* A tela da cifra: painel, carrossel de acordes, transporte e a folha do telefone. */
  cifra: {
    comoNaGravacao: "\u266A como na grava\xE7\xE3o",
    comoNaGravacaoDica: "Desenho escolhido pelas notas que o viol\xE3o e o baixo tocam neste acorde no v\xEDdeo. As setas mostram os outros.",
    acordeNavegado: "Acorde {acorde}, posi\xE7\xE3o {tempo}",
    pulsos: "Pulsos e compassos",
    compassoNumero: "Compasso {n}",
    contagemEntrada: "Entrada: {n}",
    bpmMedido: "{n} BPM medidos",
    acordesEmTempos: "em {n} tempos",
    audioReferencia: "\xC1udio de refer\xEAncia",
    treinar: "Treinar",
    abrirGravacao: "Abrir grava\xE7\xE3o",
    gravacaoAcimaSemitom: "A grava\xE7\xE3o est\xE1 1 semitom acima da cifra",
    gravacaoAcimaSemitons: "A grava\xE7\xE3o est\xE1 {semitones} semitons acima da cifra",
    gravacaoAcimaTom: "A grava\xE7\xE3o est\xE1 {semitones} semitons acima da cifra (1 tom acima)",
    gravacaoAcimaTons: "A grava\xE7\xE3o est\xE1 {semitones} semitons acima da cifra ({tones} tons acima)",
    gravacaoAbaixoSemitom: "A grava\xE7\xE3o est\xE1 1 semitom abaixo da cifra",
    gravacaoAbaixoSemitons: "A grava\xE7\xE3o est\xE1 {semitones} semitons abaixo da cifra",
    gravacaoAbaixoTom: "A grava\xE7\xE3o est\xE1 {semitones} semitons abaixo da cifra (1 tom abaixo)",
    gravacaoAbaixoTons: "A grava\xE7\xE3o est\xE1 {semitones} semitons abaixo da cifra ({tones} tons abaixo)",
    gravacaoAplicar: "Tocar no tom da grava\xE7\xE3o",
    gravacaoDispensar: "Dispensar aviso do tom da grava\xE7\xE3o",
    rolagemInstrumental: "Instrumental",
    rolagemVoltarPara: "Voltar para {tempo}",
    rolagemCancelar: "Soltar cancela",
    rolagemLetraEm: "letra em {tempo}",
    acordesPainelOcultar: "Ocultar acordes sincronizados",
    acordesPainelMostrar: "Mostrar acordes sincronizados",
    acordesAnterior: "Anterior",
    acordesAtual: "Atual",
    acordesProximo: "Pr\xF3ximo",
    acordesEmSegundos: "em {s} s",
    acordesBarraRotulo: "Tempo at\xE9 o pr\xF3ximo acorde",
    acordesIntro: "Introdu\xE7\xE3o",
    acordesAte: "at\xE9 {acorde}",
    figuraSemibreve: "Semibreve",
    figuraMinima: "M\xEDnima",
    figuraSeminima: "Sem\xEDnima",
    figuraColcheia: "Colcheia",
    figuraSemicolcheia: "Semicolcheia",
    figuraPontuada: "{figura} pontuada",
    figuraUmTempo: "{figura}, 1 tempo",
    figuraTempos: "{figura}, {n} tempos",
    rolagemTimeline: "Posi\xE7\xE3o na grava\xE7\xE3o",
    rolagemGap: "Sem se\xE7\xE3o vinculada neste tempo",
    tomAbaixar: "abaixar",
    tomOriginal: "original",
    tomSubir: "subir",
    tomDesconhecido: "Tom desconhecido",
    tomEscolher: "Escolher o tom",
    tomOpcaoOriginal: "Tom original da m\xFAsica ({tom})",
    tomOpcaoSemitom: "{tom}: {n} semitom",
    tomOpcaoSemitons: "{tom}: {n} semitons",
    tomDialogo: "Tom",
    timingVoltar: "\u2190 Voltar \xE0 cifra",
    timingNaoEncontrada: "Cifra n\xE3o encontrada.",
    videoPausar: "Pausar v\xEDdeo",
    videoTocar: "Tocar v\xEDdeo",
    videoMostrar: "Mostrar v\xEDdeo",
    videoRecolher: "Recolher (o \xE1udio continua)",
    videoArrastar: "Arraste para mover",
    videoRedimensionar: "Arraste para redimensionar",
    videoFechar: "Fechar v\xEDdeo",
    videoNaoReconhecido: "O link da source n\xE3o \xE9 um v\xEDdeo reconhecido do YouTube.",
    videoFalhouPlayer: "N\xE3o foi poss\xEDvel carregar o player do YouTube.",
    videoHospedado: "V\xEDdeo hospedado no YouTube",
    videoAbrirNoYouTube: "Abrir no YouTube \u2197",
    variacaoAnterior: "Varia\xE7\xE3o anterior",
    variacaoProxima: "Pr\xF3xima varia\xE7\xE3o",
    semPosicao: "sem posi\xE7\xE3o",
    barraAjustando: "Ajustando a posi\xE7\xE3o",
    barraPausar: "Pausar (Espa\xE7o)",
    barraPausarAria: "Pausar",
    barraVelocidadeNormal: "Voltar \xE0 velocidade normal (1\xD7)",
    barraVelocidadeNormalAria: "Voltar \xE0 velocidade normal",
    barraFecharAjustes: "Fechar ajustes da rolagem",
    barraAjustes: "Ajustes da rolagem",
    barraParar: "Parar a rolagem",
    barraInicioAria: "Voltar ao in\xEDcio",
    barraVoltarSegundos: "Voltar {s}s",
    barraVoltarSegundosAria: "Voltar {s} segundos",
    barraAvancarSegundos: "Avan\xE7ar {s}s",
    barraAvancarSegundosAria: "Avan\xE7ar {s} segundos",
    barraLoopInicio: "Marcar in\xEDcio do loop na posi\xE7\xE3o atual",
    barraLoopFim: "Marcar fim do loop na posi\xE7\xE3o atual",
    barraLoopLimpar: "Limpar o loop",
    tomGuardadoDica: "Esta cifra abre neste tom porque \xE9 o que est\xE1 guardado nos seus favoritos",
    tomGuardadoRotulo: "seu tom",
    tomSalvarDica: "Guardar {tom} nos favoritos: a cifra passa a abrir assim",
    tomEsteTom: "este tom",
    tomSalvarBotao: "Salvar tom",
    loop: "Loop",
    carregando: "Carregando cifra...",
    naoEncontrada: "Cifra n\xE3o encontrada",
    falhaAoCarregar: "N\xE3o deu para carregar a cifra agora. Tente de novo em instantes.",
    verArtista: "Perfil do artista",
    verTodasDoArtista: "Ver todas as cifras de {artista}",
    todasAsMusicasDe: "Todas as m\xFAsicas de {artista}",
    timingContribuido: "\u{1F3B5} Auto-scroll usando timing contribu\xEDdo. BPM: {bpm}, dura\xE7\xE3o: {duracao}",
    editar: "Editar",
    infoTitulo: "Informa\xE7\xF5es do Acorde",
    infoAcorde: "Acorde: {acorde}",
    infoTom: "Tom da M\xFAsica: {tom}",
    diatonicoForte: "Faz parte.",
    diatonicoTexto: "Este acorde \xE9 diat\xF4nico do tom da m\xFAsica.",
    foraForte: "Est\xE1 fora.",
    foraTexto: "Este acorde n\xE3o pertence ao tom principal da m\xFAsica. Pode ser empr\xE9stimo ou passagem.",
    seqTitulo: "Sequ\xEAncia de Acordes",
    seqSalva: "Sequ\xEAncia salva. Guarde o hash para editar depois:",
    seqHashSalvoAria: "Hash da sequ\xEAncia salva",
    seqCopiado: "\u2713 Copiado",
    seqCopiar: "Copiar",
    seqSalvando: "Salvando...",
    seqAtualizar: "Atualizar",
    seqSalvarNovo: "Salvar novo",
    seqExplicacao: "Salva instrumento, tom, filtros e varia\xE7\xF5es fixadas. Um hash \xFAnico ser\xE1 gerado.",
    seqSalvarBotao: "Salvar Sequ\xEAncia",
    seqRecentes: "Recentes:",
    seqDeletar: "Deletar",
    seqCarregarTexto: "Digite o hash para carregar uma sequ\xEAncia salva:",
    seqHashCarregarAria: "Hash da sequ\xEAncia a carregar",
    seqPlaceholder: "Cole o hash aqui...",
    seqUsar: "Usar",
    seqErroSalvar: "Erro ao salvar. Tente novamente.",
    seqErroHash: "Hash n\xE3o encontrado ou inv\xE1lido.",
    seqErroDeletar: "Erro ao deletar.",
    seq: "Sequ\xEAncia",
    seqSalvo: "Sequ\xEAncia \u2713",
    seqDica: "Salvar ou carregar sequ\xEAncia de acordes",
    painel: "Painel",
    moverPainel: "Mover painel",
    rotuloTom: "Tom:",
    rotuloVariacoes: "Varia\xE7\xF5es:",
    rotuloInstrumento: "Instrumento:",
    rotuloAfinacao: "Afina\xE7\xE3o:",
    rotuloTomCurto: "TOM:",
    rotuloPosTab: "POS.TAB:",
    rotuloBpm: "BPM:",
    versaoPrincipal: "Principal",
    grupoMusica: "M\xFAsica",
    grupoInstrumento: "Instrumento",
    grupoTransposicao: "Transposi\xE7\xE3o",
    grupoReproducao: "Reprodu\xE7\xE3o",
    grupoAcoes: "A\xE7\xF5es",
    visualizacoes: "Visualiza\xE7\xF5es",
    favoritos: "Favoritos",
    abaixarMeioTom: "Abaixar meio tom",
    aumentarMeioTom: "Aumentar meio tom",
    restaurar: "Restaurar",
    restaurarBpmDica: "Restaurar BPM da API",
    duracaoDoVideo: "Dura\xE7\xE3o medida no v\xEDdeo da source",
    duracaoDaApi: "Dura\xE7\xE3o vinda da API",
    enviarBpm: "Enviar BPM",
    enviarBpmDica: "Em breve: contribua com BPM e dura\xE7\xE3o para a comunidade",
    verVideo: "Ver v\xEDdeo",
    fecharVideo: "Fechar v\xEDdeo",
    verVideoDica: "Ver o v\xEDdeo da m\xFAsica (source)",
    timing: "Timing",
    contribuirTiming: "Contribuir timing",
    imprimir: "Imprimir",
    imprimirDica: "Abrir a folha de impress\xE3o",
    grafo: "Grafo",
    verGrafo: "Ver grafo",
    grafoDica: "Ver as passagens de acorde desenhadas como rede, sobre o ciclo de quintas",
    mashup: "Mashup",
    mashupDica: "Juntar esta m\xFAsica com outra que ande pela mesma harmonia",
    harmoniaSimples: "Harmonia simples",
    harmoniaIntermediaria: "Harmonia intermedi\xE1ria",
    harmoniaAvancada: "Harmonia avan\xE7ada",
    harmoniaMuitoAvancada: "Harmonia muito avan\xE7ada",
    harmoniaDica: "{acordes} acordes, {fora}% fora do campo harm\xF4nico, variedade de passagens {variedade} bits{modula}. Comparado com o acervo.",
    folhaHarmonia: "Harmonia",
    harmoniaVerGrafo: "Clique para ver o grafo.",
    harmoniaModula: ", muda de tom",
    rolarAuto: "Rolar Auto:",
    rolar: "Rolar",
    parar: "Parar",
    pausar: "Pausar",
    ajustando: "Ajustando",
    autoRolar: "Auto-Rolar",
    transporteGrupo: "Controles de reprodu\xE7\xE3o",
    velocidadeRolagem: "Velocidade da rolagem",
    linhaSincronizadaAuto: "Sincronizado \xB7 autom\xE1tico",
    relatoBotao: "Reportar erro",
    relatoDica: "Achou algo errado nesta cifra? Conte para a gente",
    relatoTitulo: "Reportar erro nesta cifra",
    relatoAcordes: "Acorde errado ou faltando",
    relatoLetra: "Letra errada ou faltando",
    relatoFormatacao: "Acorde fora do lugar ou texto quebrado",
    relatoTom: "Tom ou transposi\xE7\xE3o errados",
    relatoVideo: "V\xEDdeo errado ou fora do ar",
    relatoTiming: "Rolagem ou timing fora do tempo",
    relatoSite: "Bug no site (bot\xE3o, tela, travamento)",
    relatoOutro: "Outro",
    relatoDescricao: "O que est\xE1 errado? Se puder, diga onde (verso, acorde, tempo)",
    relatoDados: "Dados enviados junto",
    relatoIncluirDados: "Enviar tamb\xE9m os dados t\xE9cnicos abaixo",
    relatoEnviar: "Enviar",
    relatoCancelar: "Cancelar",
    relatoObrigado: "Obrigado! O relato chegou e vai ajudar a corrigir esta cifra.",
    relatoErro: "N\xE3o deu para enviar agora. Tente de novo.",
    relatoLimite: "Voc\xEA j\xE1 enviou v\xE1rios relatos desta cifra hoje. Obrigado!",
    reportarTiming: "Reportar problema",
    reportarTitulo: "Problema no timing",
    reportarNoTempo: "No ponto {tempo} do v\xEDdeo",
    reportarAdiantado: "A letra chega antes do canto",
    reportarAtrasado: "A letra chega depois do canto",
    reportarLetraErrada: "Destaca o verso errado",
    reportarSemLetra: "Marca letra onde n\xE3o h\xE1 canto",
    reportarOutro: "Outro problema",
    reportarComentario: "Detalhe (opcional)",
    reportarEnviar: "Enviar",
    reportarCancelar: "Cancelar",
    reportarObrigado: "Obrigado! Vamos usar isso para ajustar o timing.",
    reportarErro: "N\xE3o deu para enviar agora. Tente de novo.",
    linhaSincronizadaSemDedilhado: "Sincronizado \xB7 sem dedilhado",
    linhaSincronizadaComunidade: "Sincronizado \xB7 comunidade ({apelido})",
    rolagemRepeticao: "\u21BA repeti\xE7\xE3o",
    rolagemRepeticaoPassagem: "\u21BA repeti\xE7\xE3o {pass}/{count}",
    rolagemRepeticaoTotal: "{count}\xD7",
    rolagemRepeticaoTotalAria: "{count} passagens",
    rolagemTrocarTiming: "Trocar",
    rolagemTimingTitulo: "Escolher timing da rolagem",
    rolagemTimingPadrao: "Padr\xE3o (rolagem cont\xEDnua)",
    rolagemTimingAuto: "Autom\xE1tico (original)",
    rolagemTimingAlpha: "alpha",
    rolagemTimingAlphaAviso: "Reporte os bugs para ajudar! Use \u201CReportar problema\u201D durante a rolagem.",
    rolagemTimingSemDedilhado: "Autom\xE1tico (sem dedilhado)",
    rolagemTimingSemGravacao: "n\xE3o acompanha a grava\xE7\xE3o",
    rolagemTimingVotos: "Votos: {total}",
    rolarDica: "Espa\xE7o: retoma da posi\xE7\xE3o atual da tela",
    tocarPausarDica: "Tocar ou pausar (Espa\xE7o): retoma de onde a tela est\xE1",
    inicioDica: "Voltar ao in\xEDcio (Home)",
    voltarSegundos: "Voltar {s}s (\u2190)",
    avancarSegundos: "Avan\xE7ar {s}s (\u2192)",
    rotuloLoop: "Loop:",
    treinarSincronizado: "Sincronizado",
    treinarSoVideo: "V\xEDdeo + rolagem estimada",
    treinarSemSync: "Sem sincroniza\xE7\xE3o",
    treinarCarregando: "Buscando timing\u2026",
    ordemRotulo: "Formas por",
    formaDe: "Forma {n} de {total}",
    acordeOuvir: "Ouvir",
    acordeFavorito: "Favorita",
    acordeCurar: "Curar",
    acordesTitulo: "Acordes",
    cardTamanho: "Tamanho do card de acorde",
    cardTamanho_p: "Pequeno",
    cardTamanho_m: "M\xE9dio",
    cardTamanho_g: "Grande",
    loopExplica: "Marque o in\xEDcio (A) e o fim (B) de um trecho para repeti-lo, seja para treinar ou s\xF3 escutar.",
    rotuloLoopSecao: "Loop A/B",
    videoFixar: "Fixar o v\xEDdeo na coluna da direita",
    videoSoltar: "Soltar o v\xEDdeo (volta a flutuar)",
    playerTitulo: "Reprodutor",
    playerFixar: "Fixar o player embaixo do painel de acordes",
    playerFixarCurto: "Fixar",
    playerSoltar: "Soltar o player (volta a flutuar)",
    acordesPainelTitulo: "Acordes",
    geradoSelo: "Gerada automaticamente pelo Viola Libre",
    geradoExplica: "Esta cifra saiu do nosso pipeline: o \xE1udio do v\xEDdeo passa por modelos abertos que separam a voz, acham a letra, os acordes, a batida e a melodia.",
    geradoVoz: "Voz separada",
    geradoLetra: "Letra e tempo",
    geradoAcordes: "Acordes",
    geradoBatida: "Batida e compasso",
    geradoMelodia: "Melodia",
    geradoBase: "Base",
    geradoAviso: "Feita por m\xE1quina: pode ter erros. Se achar um, use Reportar erro.",
    geradoLerMais: "Ler mais",
    geradoLerMenos: "Ler menos",
    geradoManifesto: "Este \xE9 um projeto livre, de estudo e sem fins lucrativos. Acho que a IA, quando \xE9 realmente livre, n\xE3o segrega: ela agrega. Ela d\xE1 a habilidade de criar interfaces e tudo o que a nossa mente permite imaginar, e isso \xE9 m\xE1gico. Se voc\xEA est\xE1 usando isso, fique livre para usar os modelos e tentar voc\xEA tamb\xE9m! E se voc\xEA viu isso e ficou bravo: n\xE3o me processe, me contrate. #paz :)",
    harmoniaTitulo: "Harmonia",
    harmoniaCurtaSimples: "Simples",
    harmoniaCurtaIntermediaria: "Intermedi\xE1ria",
    harmoniaCurtaAvancada: "Avan\xE7ada",
    harmoniaCurtaMuitoAvancada: "Muito avan\xE7ada",
    rotuloTranspor: "Transpor",
    transporMenos: "Descer meio tom",
    transporMais: "Subir meio tom",
    rotuloPosicaoTab: "Posi\xE7\xE3o da tab",
    posicaoAnterior: "Posi\xE7\xE3o anterior",
    posicaoSeguinte: "Pr\xF3xima posi\xE7\xE3o",
    rotuloVelocidade: "Velocidade",
    bpmMenos: "Diminuir o BPM",
    bpmMais: "Aumentar o BPM",
    limparLoopCurto: "limpar",
    secaoRecolher: "Recolher {secao}",
    secaoExpandir: "Mostrar {secao}",
    rotuloFerramentas: "Ferramentas",
    limparLoop: "Limpar o loop",
    marcarA: "Marcar ponto A na posi\xE7\xE3o atual",
    marcarB: "Marcar ponto B na posi\xE7\xE3o atual",
    marcarALoop: "Marcar ponto A do loop",
    marcarBLoop: "Marcar ponto B do loop",
    ocultarTabs: "Ocultar Tabs",
    mostrarTabs: "Mostrar Tabs",
    tabsOcultarDica: "Ocultar as tabs",
    tabsMostrarDica: "Mostrar as tabs",
    favoritar: "Favoritar",
    favoritado: "Favoritado",
    removerFavorito: "Remover dos favoritos",
    acordesContagem: "Acordes ({n})",
    ordemFonteDica: "Qual fonte decide a primeira varia\xE7\xE3o de cada acorde",
    ordemFavoritos: "Favoritos",
    ordemFavoritosDica: "Ordena pelas posi\xE7\xF5es mais favoritadas pela comunidade",
    ordemCurados: "Curados",
    ordemCuradosDica: "Ordena pelas posi\xE7\xF5es recomendadas pelos Editores",
    ordemAlgoritmo: "Algoritmo",
    ordemAlgoritmoDica: "Sem interven\xE7\xE3o: a ordem calculada pelo app",
    restaurarFiltrosDica: "Restaurar todos os filtros ao padr\xE3o",
    filtros: "Filtros",
    filtrarDica: "Filtrar varia\xE7\xF5es de acordes",
    filtrarVariacoes: "Filtrar Varia\xE7\xF5es",
    ordenacao: "Ordena\xE7\xE3o (combin\xE1vel)",
    acordesProximos: "Acordes pr\xF3ximos",
    maisNotas: "Mais notas soando",
    abafamentoInterno: "Abafamento Interno",
    abafQualquer: "Qualquer",
    abafCom: "\u2248 Com abafamento",
    abafSem: "\u25CB Sem abafamento",
    priorizarFaceis: "Priorizar acordes f\xE1ceis",
    priorizarFaceisNota: "Exibe s\xF3 acordes sem barra, sem abafamento interno e at\xE9 traste 5",
    restaurarPadrao: "Restaurar padr\xE3o",
    fixar: "Fixar",
    fixado: "Fixado",
    soltarFixada: "Soltar varia\xE7\xE3o fixada",
    fixarDica: "Fixar varia\xE7\xE3o atual como \xE2ncora",
    usarPadrao: "Padr\xE3o",
    usarFiltro: "Filtro",
    reaplicarFiltroDica: "Reaplicar filtro neste acorde",
    ordemPadraoDica: "Usar ordem padr\xE3o neste acorde",
    barraPosicaoDica: "Clique ou arraste para reposicionar",
    secaoEmTempo: "{secao} \xB7 {tempo}",
    folhaTom: "Tom",
    folhaTomDaMusica: "Tom da m\xFAsica",
    folhaAjusteFino: "Ajuste fino",
    folhaAjusteFinoDica: "Meio tom por vez",
    folhaAjusteFinoNome: "ajuste fino do tom (meio tom)",
    folhaVoltarOriginal: "Voltar ao original",
    folhaZerar: "Zerar",
    folhaGuardarTom: "Guardar este tom",
    folhaGuardarTomDica: "A cifra passa a abrir assim nos seus favoritos",
    folhaSalvar: "Salvar",
    folhaTomFavoritos: "Tom dos favoritos",
    folhaTomFavoritosDica: "Foi por isto que a cifra abriu fora do original",
    folhaGuardado: "guardado",
    folhaEscolherTom: "Escolher o tom",
    folhaRolagem: "Rolagem",
    folhaInstrumento: "Instrumento",
    folhaInstrumentoCurto: "Instr.",
    folhaAfinacao: "Afina\xE7\xE3o",
    folhaPosicaoTab: "Posi\xE7\xE3o da tab",
    folhaPosicaoTabDica: "Onde a tab \xE9 escrita no bra\xE7o",
    folhaPosicaoTabNome: "posi\xE7\xE3o da tab no bra\xE7o",
    folhaOpcoes: "Op\xE7\xF5es",
    folhaEstaCifra: "Esta cifra",
    folhaVariacao: "Varia\xE7\xE3o",
    folhaVariacaoDica: "{views} views \xB7 {favoritos} favoritos",
    folhaTabs: "Tabs",
    folhaTabsDica: "Ocultar encurta bastante a cifra",
    folhaOcultar: "Ocultar",
    folhaMostrar: "Mostrar",
    folhaAndamento: "Andamento",
    folhaDuracao: "Dura\xE7\xE3o \u23F1 {duracao}",
    folhaApiBpm: "API: {bpm}",
    folhaRestaurarBpm: "Restaurar BPM da API",
    folhaAcoes: "A\xE7\xF5es"
  },
  /* O painel de tonalidade: papéis dos acordes, confiança e a conta aberta. */
  tom: {
    papelCampo: "do campo harm\xF4nico",
    papelDominante: "dominante de passagem",
    papelPreparacao: "ii de um ii-V",
    papelEmprestado: "emprestado de outro modo",
    papelTonicizacao: "passa por outro tom",
    papelEstranho: "sem explica\xE7\xE3o neste tom",
    confiancaAlta: "alta",
    confiancaMedia: "m\xE9dia",
    confiancaBaixa: "baixa",
    confianca: "Confian\xE7a",
    avancado: "avan\xE7ado",
    avancadoDica: "Ver a conta inteira: de onde saiu a pontua\xE7\xE3o e o papel de cada acorde",
    encaixeDica: "Encaixe da cole\xE7\xE3o: {valor}",
    repousoDica: "Repouso: {valor}",
    encaixeDasNotas: "encaixe das notas",
    repouso: "repouso",
    modoRaro: "modo raro",
    semSinalDeRepouso: "Nenhum sinal de repouso apontou para este tom. Ele est\xE1 aqui s\xF3 pelo encaixe das notas, que n\xE3o sabe dizer onde a m\xFAsica pousa.",
    porQuePousa: "Por que a m\xFAsica pousa aqui",
    acordesDistintos: "Os {n} acordes distintos da cifra",
    alternativa: "alternativa",
    maisProvavel: "mais prov\xE1vel",
    pontos: "{n} pts",
    deTotal: "{n} de {total}",
    deFora: "{n} de fora",
    grauUsado: "{grau} \xB7 {acorde} (a m\xFAsica usa)",
    grauNaoUsado: "{grau} \xB7 {acorde} (n\xE3o aparece)",
    acordeComDetalhe: "{acorde} \xB7 {detalhe}",
    tonsPossiveis: "Tons poss\xEDveis: campo harm\xF4nico",
    campoHarmonico: "Campo harm\xF4nico",
    legendaCampo: "Em azul, os graus que aparecem na cifra. Dominante de passagem e acorde emprestado de outro modo contam na conta acima, mas n\xE3o marcam grau: n\xE3o s\xE3o do campo. Trecho que passa por outro tom n\xE3o conta, porque tem nome, mas n\xE3o \xE9 deste tom.",
    comoFoiFeita: "Como esta leitura foi feita",
    contaParte1: "A pontua\xE7\xE3o s\xF3 compara candidatos entre si, n\xE3o tem unidade. A confian\xE7a sai da margem sobre o melhor rival de",
    contaOutroTom: "outro tom",
    contaMargem: ", aqui {pct}%",
    contaParte2: ": rival que chega ao mesmo tom por outro modo n\xE3o conta, porque a\xED a d\xFAvida \xE9 de campo e n\xE3o de tom.",
    contaModula: " A m\xFAsica n\xE3o firma um tom s\xF3, e os trechos n\xE3o t\xEAm fronteira n\xEDtida para apontar.",
    detalheDoCampo: "{n} do campo harm\xF4nico",
    detalheDominantes: "{n} dominante(s) de passagem",
    detalhePreparacoes: "{n} preparando um ii-V",
    detalheEmprestados: "{n} emprestado(s) de outro modo",
    detalheTonicizados: "{n} num trecho que passa por outro tom",
    detalheSemNome: "{n} sem explica\xE7\xE3o neste tom"
  },
  /* Mashup: duas músicas comparadas trecho a trecho, em graus, para tocar uma dentro da outra. */
  mashups: {
    seoTitle: "Mashups da comunidade",
    seoDescription: "Mashups de cifras que as pessoas montaram e avaliaram, e os j\xE1 conhecidos na internet.",
    titulo: "Mashups da comunidade",
    resumo: "{pares} pares",
    explicacao: "Pares que algu\xE9m montou e avaliou, e mashups que j\xE1 existem na internet. Para descobrir um par novo, monte o seu e avalie: ele entra na lista.",
    buscar: "Buscar m\xFAsica ou artista...",
    maisVotados: "Mais votados",
    melhorAvaliados: "Melhor avaliados",
    recentes: "Recentes",
    mostrarMais: "Mostrar mais",
    nenhum: "Nenhum mashup com essa busca.",
    vazio: "Ainda n\xE3o h\xE1 mashups avaliados. Monte o primeiro.",
    carregando: "Carregando mashups...",
    votos: "{casa} de {votos} dizem que casa",
    media: "M\xE9dia {media} de 5",
    conhecido: "Mashup conhecido na internet",
    conhecidoEm: "Conhecido \xB7 {fonte}",
    montarUm: "Montar um mashup",
    ouvir: "Ouvir {a} com {b}"
  },
  mashup: {
    jaMontaramCom: "J\xE1 montaram com {titulo}",
    maisVotados: "Os mashups mais votados",
    estaMusica: "esta m\xFAsica",
    verTodos: "Mashups da comunidade",
    seoTitle: "Mashup de cifras",
    seoDescription: "Descubra onde duas m\xFAsicas cabem uma dentro da outra: mesmo tom, mesma harmonia, mesmo andamento.",
    titulo: "Mashup",
    explicacao: "Escolha duas m\xFAsicas. A harmonia de cada trecho \xE9 comparada em graus, e os peda\xE7os que se encaixam viram um roteiro.",
    musicaA: "M\xFAsica base",
    musicaB: "M\xFAsica convidada",
    buscar: "Buscar m\xFAsica...",
    semResultado: "Nenhuma m\xFAsica encontrada.",
    trocarMusica: "Trocar m\xFAsica",
    inverter: "Inverter base e convidada",
    abrirCifra: "Abrir cifra",
    escolhaDuas: "Escolha as duas m\xFAsicas para comparar.",
    carregando: "Lendo as duas cifras...",
    erroCarregar: "N\xE3o deu para carregar esta cifra.",
    semAnalise: "N\xE3o deu para reconhecer os acordes de uma das m\xFAsicas.",
    encaixe: "Encaixe",
    notaAlta: "Casam muito bem",
    notaMedia: "D\xE1 para juntar",
    notaBaixa: "Pouco em comum",
    tom: "Tom",
    mesmoTom: "Mesmo tom: toque {musica} sem transpor.",
    transpor: "Transponha {musica} em {n} semitons para ficar em {tom}.",
    modosDiferentes: "Uma \xE9 maior e a outra \xE9 menor: juntar as duas muda o clima da convidada.",
    andamento: "Andamento",
    andamentoIgual: "{a} e {b} BPM: o mesmo pulso.",
    andamentoAjuste: "{a} e {b} BPM: a convidada precisa de {ajuste}% no andamento.",
    andamentoDobro: "Conta no dobro do pulso da convidada.",
    andamentoMetade: "Conta na metade do pulso da convidada.",
    semTiming: "Sem timing de {musica}: o andamento ficou fora da conta.",
    roteiroDica: "A forma segue a m\xFAsica base. Os trechos da convidada entram onde a base j\xE1 est\xE1 na harmonia certa. O player toca um v\xEDdeo de cada vez.",
    blocoA: "Base",
    blocoB: "Convidada",
    blocoSobrepor: "Mesma harmonia",
    pares: "Trechos que se encaixam",
    semPares: "Nenhum trecho das duas anda pela mesma harmonia.",
    semRotulo: "Sem r\xF3tulo",
    abaTocar: "Tocar",
    abaAnalise: "An\xE1lise",
    trocarMusicas: "Trocar m\xFAsicas",
    tomDoMashup: "Tom do mashup",
    descerTom: "Descer meio tom",
    subirTom: "Subir meio tom",
    tocarDaqui: "Tocar daqui",
    semTrecho: "sem timing",
    tocarMashup: "Tocar o mashup",
    pausar: "Pausar",
    continuar: "Continuar",
    anterior: "Bloco anterior",
    proximo: "Pr\xF3ximo bloco",
    seguirCifra: "Seguir a cifra",
    tocandoAgora: "Agora: {bloco}",
    fimDoMashup: "Fim do mashup",
    semVideo: "Sem v\xEDdeo",
    semSincronia: "Sem timing de {musica}: os blocos dela n\xE3o sincronizam.",
    timingDeOutra: "O timing de {musica} \xE9 de outra grava\xE7\xE3o: os blocos dela n\xE3o sincronizam.",
    velocidadeConvidada: "Convidada a {vel}\xD7 para acompanhar a base.",
    avaliarTitulo: "Avaliar este mashup",
    avaliarPergunta: "As duas casam?",
    casa: "Casa",
    naoCasa: "N\xE3o casa",
    suaNota: "Sua nota",
    estrela: "{n} de 5",
    obrigado: "Voto registrado.",
    votosResumo: "{votos} voto(s): {pct}% dizem que casa",
    mediaResumo: "m\xE9dia {media} de 5",
    votoSoLocal: "Seu voto est\xE1 guardado neste navegador. A contagem coletiva aparece quando o servidor receber os votos.",
    notaDoMotor: "Nota do motor: {pct}%"
  },
  /* O grafo harmônico: a cifra como rede de passagens sobre o ciclo de quintas. */
  grafo: {
    seoTitle: "Grafo harm\xF4nico de {musica}",
    seoDescription: "As transi\xE7\xF5es de acordes de {musica} desenhadas como rede, sobre o ciclo de quintas.",
    erroCarregar: "N\xE3o deu para carregar esta cifra.",
    montando: "Montando o grafo\u2026",
    voltarACifra: "Voltar \xE0 cifra",
    tomLabel: "Tom",
    confianca: "confian\xE7a {nivel}",
    explicacaoAntes: "Cada disco \xE9 um acorde da cifra; cada seta, uma passagem realmente tocada, mais grossa quanto mais vezes acontece. Os acordes est\xE3o dispostos pelo",
    cicloDeQuintas: "ciclo de quintas",
    explicacaoDepois: ", e n\xE3o pela ordem em que aparecem: assim os sete graus do tom formam um arco cont\xEDnuo, e tudo que a m\xFAsica pega de fora cai visivelmente para fora dele.",
    mostrarAoMenos: "mostrar passagens repetidas ao menos",
    vezes: "vez(es)",
    contagem: "{mostradas} de {total} passagens \xB7 {acordes} acordes",
    soltar: "soltar {acorde}",
    aproximar: "Aproximar",
    afastar: "Afastar",
    enquadrar: "Enquadrar tudo de novo",
    legendaAcordes: "acordes:",
    legendaPassagens: "passagens:",
    movQuarta: "quarta (cad\xEAncia)",
    movSegunda: "segunda",
    movTerca: "ter\xE7a",
    movCromatico: "crom\xE1tico",
    movTritono: "tr\xEDtono",
    movNenhum: "mesma fundamental",
    papelEstranho: "sem explica\xE7\xE3o no tom",
    arestaTitulo: "{de} \u2192 {para} \xB7 {vezes}\xD7 \xB7 {movimento}",
    noTitulo: "{acorde} \xB7 {papel} \xB7 {vezes}\xD7",
    noGrau: "grau {grau}"
  },
  /* Dicionário de acordes: diagramas, seletor de acorde, braço interativo e editor. */
  acordes: {
    rotuloPar: "{numero}\xBA par",
    rotuloCorda: "Corda {numero}",
    abafamentoInternoAviso: "Abafamento Interno",
    tabRotulo: "Tab",
    tabNaoReconhecida: "n\xE3o reconhecida",
    pianoNaturais: "Teclado: notas naturais (D\xF3 R\xE9 Mi F\xE1 Sol L\xE1 Si)",
    pianoCromatico: "Teclado: escala crom\xE1tica completa (12 notas)",
    pianoSeloCromatico: "12 notas",
    onboardingTexto: "Escolha seu instrumento principal para carregarmos automaticamente a afina\xE7\xE3o certa sempre que voc\xEA abrir uma cifra ou o dicion\xE1rio de acordes. D\xE1 para trocar a qualquer momento depois.",
    selecionarAcorde: "Selecionar Acorde",
    quintaBemol: "5\xAA Bemol",
    limpar: "Limpar",
    modificarAcorde: "Modificar acorde:",
    notaTocada: "nota tocada",
    tocar: "\u25B6 Tocar",
    resetar: "\u21BA Resetar",
    enviandoRanking: "Enviando ranking...",
    rankingEnviado: "\u2714 Ranking enviado",
    aplicar: "Aplicar",
    aumentarSemitom: "Aumentar meio tom (+1 semitom)",
    diminuirSemitom: "Diminuir meio tom (-1 semitom)",
    instrumentoRotulo: "Instrumento:",
    afinacaoPersonalizada: "Personalizada",
    modoInterativo: "Modo Interativo",
    notasPressionadas: "Notas Pressionadas:",
    acordesIdentificados: "Acordes Identificados:",
    nenhumAcordeMapeado: "Nenhum acorde mapeado",
    dificuldade: "Dificuldade:",
    dificuldadeRotulo: "Dificuldade",
    facil: "F\xE1cil",
    media: "M\xE9dia",
    dificil: "Dif\xEDcil",
    curadaPelosEditores: "Varia\xE7\xE3o curada pelos Editores",
    curarVariacao: "Curar esta varia\xE7\xE3o como recomendada",
    infoTeoria: "Informa\xE7\xF5es de Teoria (Tom)",
    modificarNoBraco: "Modificar acorde no bra\xE7o",
    priorizarVariacao: "Priorizar esta varia\xE7\xE3o (subir posi\xE7\xE3o entre as curadas)",
    baixarPrioridade: "Baixar prioridade desta varia\xE7\xE3o",
    variacaoAnterior: "Varia\xE7\xE3o Anterior",
    variacaoProxima: "Pr\xF3xima Varia\xE7\xE3o",
    qualidadeExtensoes: "Qualidade e Extens\xF5es:",
    qualidadeTriade: "Qualidade Tr\xEDade:",
    maior: "Maior",
    menor: "Menor",
    diminuto: "Diminuto",
    aumentado: "Aumentado",
    setimaOuSexta: "Adicionar S\xE9tima (7\xAA) ou Sexta (6):",
    notaCustomizada: "Adicionar Nota Customizada (Disson\xE2ncia):",
    baixoNaNota: "Baixo na Nota (Opcional):",
    baixoNenhum: "Nenhum (Baixo no tom fundamental)",
    posicoes: "Posi\xE7\xF5es:",
    limparSelecao: "Limpar sele\xE7\xE3o de acordes",
    configuracaoInstrumento: "Configura\xE7\xE3o do Instrumento",
    afinacao: "Afina\xE7\xE3o:",
    ajusteFinoCordas: "Ajuste Fino das Cordas:",
    dicaSetas: "Dica: use as setas para criar afina\xE7\xF5es alternativas instantaneamente.",
    dicionarioInverso: "Dicion\xE1rio Inverso (Clique no Bra\xE7o)",
    todosOsGraus: "Todos os graus presentes",
    perfeito: "Perfeito",
    baixoDiferente: "Baixo em nota diferente da fundamental",
    invertido: "Invertido",
    inverterVisualizacao: "Alternar entre visualiza\xE7\xE3o padr\xE3o e invertida",
    inverter: "\u2195 Inverter",
    legendaNotaDoAcorde: "nota do acorde (clique p/ acrescentar)",
    legendaTonica: "t\xF4nica",
    resultaEm: "Resulta em",
    tambem: "tb: {acordes}",
    notas: "Notas",
    notacao: "Nota\xE7\xE3o",
    sugestaoDeEditor: "\u{1F3C6} ser\xE1 enviado como sugest\xE3o de Editor",
    falhaRanking: "\u2717 Falha ao enviar ranking"
  },
  /* Os diálogos de boas-vindas e o acesso de editor. */
  modais: {
    instrumentoPergunta: "\u{1F3B8} Qual \xE9 o seu instrumento?",
    instrumentoViolaoGuitarra: "Viol\xE3o/Guitarra",
    instrumentoPular: "Decidir depois (usar Viola Caipira)",
    editorTitulo: "Acesso de Editor",
    editorAutenticado: "Voc\xEA est\xE1 autenticado como Editor.",
    editorPoderes: "Com grandes poderes v\xEAm grandes responsabilidades. Curar os melhores acordes ajuda toda a comunidade.",
    editorRestrito: "Este sistema \xE9 restrito para curadores oficiais do Viola Libre. Insira o seu Token de Acesso pessoal abaixo para autenticar.",
    editorTokenRotulo: "Token de Editor:",
    editorSucesso: "\u2714\uFE0F Autenticado com sucesso!",
    editorAutenticando: "Autenticando...",
    editorAutenticar: "Autenticar",
    editorErroVazio: "O token n\xE3o pode estar vazio.",
    editorErroFormato: "Token inv\xE1lido. O formato esperado n\xE3o foi reconhecido.",
    editorErroCaracteres: "Token cont\xE9m caracteres inv\xE1lidos.",
    editorErroNaoReconhecido: "Token inv\xE1lido ou n\xE3o reconhecido.",
    editorErroTentativas: "Muitas tentativas. Aguarde um minuto e tente novamente.",
    editorErroRede: "N\xE3o foi poss\xEDvel autenticar agora. Tente novamente em instantes."
  },
  /* Guardar as cifras favoritas no aparelho. */
  offline: {
    ofertaTitulo: "Guardar seus favoritos no aparelho?",
    ofertaTexto: 'Suas {n} cifras ficam guardadas aqui (~{tamanho}) e passam a abrir na hora, inclusive o "Pr\xF3xima" de dentro da m\xFAsica, e continuam leg\xEDveis se a internet cair no meio do uso. Os favoritos novos s\xE3o guardados sozinhos da\xED em diante.',
    ofertaSim: "Sim, guardar",
    ofertaAgoraNao: "Agora n\xE3o",
    ofertaOndeMudar: 'd\xE1 para mudar em "No aparelho"',
    painelTitulo: "Cifras guardadas no aparelho",
    painelTexto: 'Guardar faz a cifra abrir na hora, inclusive o "Pr\xF3xima" de dentro da m\xFAsica, e continuar leg\xEDvel se a internet cair no meio do uso. N\xE3o substitui a internet para abrir o site: para isso o navegador ainda precisa de sinal na primeira carga.',
    painelResumo: "{itens} de {total} cifras \xB7 {bytes}",
    painelEspaco: "o navegador oferece {total} para este site",
    painelAutomatico: "Guardar meus favoritos automaticamente",
    painelGuardando: "Guardando {feitas} de {total}\u2026",
    painelFalhas: "({n} falhou)",
    painelParar: "Parar",
    painelTudoGuardadoDica: "Toda a sua estante j\xE1 est\xE1 guardada",
    painelGuardarTodosDica: "Guardar todos os favoritos no aparelho",
    painelTudoGuardado: "Tudo j\xE1 est\xE1 no aparelho",
    painelGuardarTodos: "Guardar todos ({n}, ~{tamanho})",
    painelApagar: "Apagar as guardadas"
  },
  /* O caderno local: criar e editar a própria cifra, guardada no navegador. */
  minhasCifras: {
    titulo: "Minhas Cifras",
    novaCifra: "+ Nova Cifra",
    vazioTitulo: "Nenhuma cifra criada ainda",
    vazioTexto: "Crie suas pr\xF3prias cifras com letras, acordes, tom e BPM. A rolagem autom\xE1tica acompanha o ritmo da m\xFAsica.",
    verCifra: "Ver Cifra",
    editar: "Editar",
    excluirDica: "Excluir cifra",
    confirmarExcluir: "Excluir esta cifra permanentemente?",
    tomDe: "{artista} \xB7 Tom: {tom}",
    editarCifra: "Editar Cifra",
    novaCifraTitulo: "Nova Cifra",
    excluir: "Excluir",
    salvar: "Salvar",
    informacoes: "Informa\xE7\xF5es da M\xFAsica",
    campoTitulo: "T\xEDtulo *",
    campoTituloExemplo: "Ex: Tocando em Frente",
    campoArtista: "Artista / Autor *",
    campoArtistaExemplo: "Ex: Almir Sater",
    campoGenero: "G\xEAnero",
    campoTom: "Tom",
    bpmAria: "Andamento em BPM",
    bpmFaixa: "40 (lento) a 220 (r\xE1pido)",
    tapTempo: "Tap Tempo",
    tapTempoDica: "Toque no ritmo da m\xFAsica para detectar o BPM automaticamente",
    bpmExplicacao: "A rolagem autom\xE1tica no visualizador \xE9 sincronizada com este BPM. Ajuste at\xE9 acompanhar a m\xFAsica real.",
    letraEAcordes: "Letra e Acordes",
    colchetesAntes: "Coloque acordes entre",
    colchetes: "[colchetes]",
    colchetesDepois: "antes da s\xEDlaba:",
    colchetesExemplo: "[G]Tocando em fren[D7]te",
    conteudoExemplo: "[G]Tocando em frente\n[D7]como um velho boia[G]deiro\n\n[G]E estrada eu [D7]sou",
    preVisualizacao: "Pr\xE9-visualiza\xE7\xE3o ao Vivo",
    preVisualizacaoVazia: "A pr\xE9-visualiza\xE7\xE3o aparece aqui enquanto voc\xEA digita...",
    generoOutro: "Outro"
  },
  /* A estante: categorias, busca, ordenação, exportar, importar e compartilhar por link. */
  favoritos: {
    linkResumo: "{n} cifra(s) no link, com o tom que voc\xEA escolheu para cada uma e s\xF3 com as etiquetas das gavetas marcadas acima. Quem abrir v\xEA a lista e decide se quer somar \xE0 estante dele: nada \xE9 importado sozinho, e o link n\xE3o leva a sua identidade.",
    montandoLink: "Montando o link\u2026",
    linkNaoCabe: '{n} m\xFAsicas n\xE3o cabem num link. Use "Exportar > Lista para compartilhar" e mande o arquivo, ou compartilhe uma categoria de cada vez.',
    fechar: "Fechar",
    noAparelho: "No aparelho",
    ordemValeEm: "A ordem vale s\xF3 em \u201C{categoria}\u201D.",
    categoria: "Categoria",
    ordemRecentes: "Mais recentes",
    ordemTitulo: "T\xEDtulo (A-Z)",
    ordemArtista: "Artista (A-Z)",
    ordemManual: "Minha ordem",
    sincronizar: "Sincronizar",
    compartilhar: "Compartilhar",
    exportar: "Exportar",
    importar: "Importar",
    syncRecuperadas: "{n} cifra(s) recuperada(s) do servidor.",
    syncJaSincronizado: "Tudo j\xE1 estava sincronizado.",
    semFavoritosParaExportar: "N\xE3o h\xE1 favoritos para exportar.",
    backupBaixado: "Backup pessoal baixado. Guarde o arquivo e n\xE3o compartilhe: quem o importar assume sua identidade.",
    listaBaixada: "Lista baixada sem identidade. Pode compartilhar \xE0 vontade.",
    arquivoGrande: "Arquivo grande demais para ser uma lista de favoritos.",
    erroLerBackup: "N\xE3o foi poss\xEDvel ler o backup.",
    erroLerLista: "N\xE3o foi poss\xEDvel ler a lista.",
    erroCopiar: "O navegador n\xE3o deixou copiar. Selecione o link e copie \xE0 m\xE3o.",
    adicionadas: "{n} cifra(s) adicionada(s).",
    adicionadasAEstante: "{n} cifra(s) adicionada(s) \xE0 sua estante.",
    identidadeAdotada: " Identidade do backup adotada e sincronizada com o servidor.",
    linkDestaLista: "Link desta lista",
    nomeDaLista: "Nome da lista",
    nomeDaListaNota: "\xE9 o que a pessoa v\xEA antes de importar",
    nomeDaListaExemplo: "Ex.: Roda de ter\xE7a",
    oQueVaiNoLink: "O que vai no link",
    cifrasSemCategoria: "Cifras sem categoria",
    marcarTudo: "Marcar tudo",
    limpar: "Limpar",
    nadaMarcado: "Nada marcado: escolha ao menos uma categoria acima.",
    lendoLink: "Lendo a lista que veio no link\u2026",
    linkAria: "Link da lista compartilhada",
    copiado: "Copiado",
    copiar: "Copiar",
    enviar: "Enviar",
    linkLongo: "Link longo ({n} caracteres): alguns aplicativos de mensagem cortam endere\xE7os grandes. Se chegar quebrado do outro lado, mande uma categoria por vez ou use o arquivo de exportar.",
    comoExportar: "Como quer exportar?",
    backupPessoal: "Backup pessoal (com identidade)",
    backupPessoalNota1: "Recupera tudo, inclusive o que est\xE1 no servidor.",
    backupPessoalNaoCompartilhe: "N\xE3o compartilhe:",
    backupPessoalNota2: "quem importar este arquivo passa a ser voc\xEA para o site.",
    listaParaCompartilhar: "Lista para compartilhar (sem identidade)",
    listaParaCompartilharNota: "S\xF3 as m\xFAsicas e categorias. Seguro de mandar para um amigo.",
    identidadeDiferente: "Este backup traz uma identidade diferente",
    identidadeTexto1: "As m\xFAsicas ser\xE3o adicionadas de qualquer forma. A pergunta \xE9 sobre a identidade: adot\xE1-la",
    identidadeForte: "desliga este navegador dos seus favoritos atuais no servidor",
    identidadeTexto2: "(sem login, n\xE3o h\xE1 como recuper\xE1-los depois) e o liga aos do dono do arquivo. S\xF3 adote se o backup for",
    identidadeSeu: "seu",
    soAsMusicas: "S\xF3 as m\xFAsicas (recomendado)",
    adotarIdentidade: "\xC9 meu backup, adotar a identidade",
    descartarPergunta: "Descartar a lista \u201C{nome}\u201D?",
    descarteRemovidas: "{n} cifra(s) saem dos seus favoritos: vieram nesta lista e n\xE3o est\xE3o em mais nenhuma.",
    descarteMantidas: "{n} continuam na estante: j\xE1 eram suas antes do link, ou voc\xEA as guardou em outra categoria.",
    descartarLista: "Descartar a lista",
    categoriasContagem: "Categorias ({n})",
    categorias: "Categorias",
    categoriasCurto: "Cat.",
    todos: "Todos",
    semCategoria: "Sem categoria",
    renomearCategoria: "Renomear a categoria {nome}",
    renomearCategoriaDica: "Renomear categoria",
    listaRecebidaAria: "Lista recebida por link",
    descartarListaDica: "Descartar a lista e as cifras que vieram com ela",
    apagarCategoriaDica: "Apagar categoria (as cifras continuam nos favoritos)",
    novaCategoriaAria: "Nome da nova categoria",
    novaCategoriaPlaceholder: "Nova categoria",
    criarCategoriaDica: "Criar categoria",
    buscarAria: "Buscar nos favoritos por m\xFAsica ou artista",
    buscarPlaceholder: "Buscar por m\xFAsica ou artista",
    limparBusca: "Limpar busca",
    reordenarDica: "Arraste pelo \u283F, use \u25B2\u25BC ou digite o n\xFAmero da posi\xE7\xE3o.",
    reordenarBusca: "Limpe a busca para reordenar: a ordem \xE9 da categoria inteira, n\xE3o do resultado filtrado.",
    nenhumaNaBusca: "Nenhuma cifra nesta categoria corresponde \xE0 busca.",
    abrirCifra: "Abrir cifra",
    organizarDica: "Organizar em categorias",
    removerDica: "Remover dos favoritos",
    rodape: "Seus favoritos ficam salvos neste navegador e funcionam offline. Como o site n\xE3o tem login,",
    rodapeForte: "exportar \xE9 a \xFAnica forma de n\xE3o perd\xEA-los",
    rodapeDepois: 'ao limpar o navegador ou trocar de aparelho. O backup pessoal leva sua identidade junto: trate-o como uma senha e use a op\xE7\xE3o "para compartilhar" quando for mandar a lista para algu\xE9m.',
    listaCompartilhada: "Lista compartilhada: \u201C{nome}\u201D",
    alguemCompartilhou: "Algu\xE9m compartilhou uma lista com voc\xEA",
    ofertaSao: "S\xE3o {n} cifra(s)",
    ofertaEmCategorias: "em {n} categoria(s) ({nomes})",
    ofertaSoma: "Adicionar soma \xE0 sua estante: nada do que j\xE1 est\xE1 l\xE1 \xE9 apagado ou trocado",
    ofertaCategoriasFundem: ", e as categorias com o mesmo nome viram uma s\xF3",
    ofertaEMais: "e mais {n}\u2026",
    ofertaGuardarEm: "Guardar numa categoria:",
    ofertaNomeCategoriaAria: "Nome da categoria onde guardar a lista recebida",
    ofertaNomeCategoria: "Nome da categoria",
    ofertaAdicionar: "Adicionar aos meus favoritos",
    ofertaAgoraNao: "Agora n\xE3o",
    arrasteDica: "Arraste para reordenar",
    posicaoAria: "Posi\xE7\xE3o de {titulo} na categoria, de 1 a {total}",
    subirAria: "Subir {titulo}",
    descerAria: "Descer {titulo}",
    fecharSeletorAria: "Fechar seletor de categorias",
    crieCategoriaPrimeiro: "Crie uma categoria na barra lateral primeiro.",
    vazioTexto1: "Nenhuma cifra favoritada ainda. Abra uma cifra e clique em",
    vazioForte: "Favoritar",
    vazioTexto2: ": ela aparece aqui e voc\xEA pode organiz\xE1-la em categorias.",
    procurarCifras: "Procurar cifras",
    meusFavoritosTitulo: "Meus favoritos no Viola Libre",
    todosOsFavoritos: "Todos os favoritos"
  },
  /* Falhas que o serviço devolve como CHAVE, para a tela escolher o idioma. */
  erros: {
    linkSemLista: "O link n\xE3o traz nenhuma lista.",
    linkGrande: "O link \xE9 grande demais para ser uma lista de favoritos.",
    linkIncompleto: "O link parece incompleto ou foi cortado no caminho.",
    navegadorAntigo: "Este navegador \xE9 antigo demais para abrir listas por link. Pe\xE7a o arquivo .json.",
    linkNaoEhLista: "Este link n\xE3o \xE9 uma lista de favoritos do Viola Libre.",
    listaVazia: "A lista compartilhada est\xE1 vazia.",
    arquivoGrande: "Arquivo grande demais para ser uma lista de favoritos.",
    jsonInvalido: "O arquivo n\xE3o \xE9 um JSON v\xE1lido.",
    naoEhBackup: "Este arquivo n\xE3o \xE9 um backup de favoritos do Viola Libre.",
    backupCorrompido: "O backup est\xE1 corrompido ou \xE9 de uma vers\xE3o incompat\xEDvel.",
    musicasDemais: "Backup com m\xFAsicas demais (limite de {limite}).",
    categoriasDemais: "Backup com categorias demais (limite de {limite})."
  },
  /* O guia de teoria. A versão em inglês adapta o solfejo: «Dó» é o nome brasileiro de C,
     e para quem lê em inglês isso vira informação sobre a cifra, não tradução dela. */
  teoria: {
    topicos: "T\xF3picos de Teoria",
    trilha: "Teoria Musical",
    anterior: "<- Anterior",
    proximo: "Pr\xF3ximo ->",
    catBasica: "Teoria B\xE1sica",
    catHarmonia: "Harmonia",
    catViola: "Viola Caipira",
    catPratica: "Pr\xE1tica",
    licao1Titulo: "1. Notas Musicais e Escala Crom\xE1tica",
    licao1H: "A base de tudo: o que s\xE3o as notas?",
    licao1P1a: "Na m\xFAsica ocidental, existem apenas",
    licao1P1forte: "12 notas poss\xEDveis",
    licao1P1b: ". Sete delas s\xE3o as notas naturais que voc\xEA provavelmente j\xE1 conhece:",
    licao1P2a: "As outras 5 notas s\xE3o os",
    licao1P2forte: "acidentes",
    licao1P2b: "(sustenidos ou bem\xF3is), que ficam nos intervalos entre as notas naturais:",
    licao1Sustenido: "Sustenido (#):",
    licao1SustenidoTexto: "Eleva a nota em meio tom (1 casa para cima no bra\xE7o).",
    licao1Bemol: "Bemol (b):",
    licao1BemolTexto: "Reduz a nota em meio tom (1 casa para baixo no bra\xE7o).",
    licao1P3a: "A sequ\xEAncia circular destas 12 notas \xE9 chamada de",
    licao1P3forte: "Escala Crom\xE1tica",
    licao1Cromatica: "C - C#/Db - D - D#/Eb - E - F - F#/Gb - G - G#/Ab - A - A#/Bb - B - C (oitava)",
    aviso: "AVISO:",
    licao1Aviso: "Entre as notas Mi (E) e F\xE1 (F) e entre Si (B) e D\xF3 (C) N\xC3O existem notas intermedi\xE1rias (n\xE3o h\xE1 E# ou B# na escala padr\xE3o).",
    licao2Titulo: "2. Como Ler Cifras",
    licao2H: "Cifras: a linguagem dos acordes",
    licao2P1a: "As",
    licao2P1forte: "cifras",
    licao2P1b: "s\xE3o um sistema de letras usado para representar os acordes de forma r\xE1pida e universal. Cada uma das 7 notas tem uma letra correspondente:",
    licao2Simbolos: "S\xEDmbolos comuns de extens\xF5es:",
    licao2Sozinha: "Letra sozinha (ex: C):",
    licao2SozinhaTexto: "Acorde maior (D\xF3 maior).",
    licao2Menor: 'Letra com "m" (ex: Cm):',
    licao2MenorTexto: "Acorde menor (D\xF3 menor).",
    licao2Setima: "N\xFAmero 7 (ex: C7):",
    licao2SetimaTexto: "Acorde com s\xE9tima (D\xF3 com s\xE9tima dominante).",
    licao2Acidentes: "Sustenidos/bem\xF3is (ex: C#, Bb):",
    licao2AcidentesTexto: "Notas alteradas (D\xF3 sustenido, Si bemol).",
    licao2Diagramas: "Como ler os diagramas de acordes:",
    licao2DiagramasP: "Neste site, as posi\xE7\xF5es dos acordes s\xE3o exibidas em diagramas gr\xE1ficos. Veja como l\xEA-los:",
    licao2Verticais: "Linhas verticais:",
    licao2VerticaisTexto: "Representam as cordas do instrumento (a corda mais grave fica na esquerda ou acima, dependendo da orienta\xE7\xE3o).",
    licao2Horizontais: "Linhas horizontais:",
    licao2HorizontaisTexto: "Representam os trastes (casas) no bra\xE7o do instrumento.",
    licao2Circulos: "C\xEDrculos no bra\xE7o:",
    licao2CirculosTexto: "Indicam onde voc\xEA deve apertar com a ponta dos dedos. Os n\xFAmeros dentro do c\xEDrculo (1 a 4) indicam qual dedo da m\xE3o esquerda usar (1: indicador, 2: m\xE9dio, 3: anelar, 4: m\xEDnimo).",
    licao2X: 'Indicador "X":',
    licao2XTexto: "Posicionado no topo de uma corda, indica que aquela corda n\xE3o deve ser tocada (deve ser abafada).",
    licao2Zero: 'Indicador "0" (ou c\xEDrculo aberto):',
    licao2ZeroTexto: "Indica que a corda deve ser tocada aberta (solta).",
    licao3Titulo: "3. O que s\xE3o Acordes e sua Estrutura",
    licao3H: "Como os acordes s\xE3o formados",
    licao3P1a: "Um acorde \xE9 formado por 3 ou mais notas tocadas simultaneamente. A estrutura b\xE1sica de um acorde \xE9 a",
    licao3P1forte: "Tr\xEDade",
    licao3P1b: ", composta por:",
    licao3Tonica: "T\xF4nica (I):",
    licao3TonicaTexto: "D\xE1 o nome ao acorde (a nota fundamental).",
    licao3Terca: "Ter\xE7a (III):",
    licao3TercaTexto: "Define se o acorde \xE9 alegre (ter\xE7a maior, 4 semitons) ou triste (ter\xE7a menor, 3 semitons).",
    licao3Quinta: "Quinta (V):",
    licao3QuintaTexto: "D\xE1 sustenta\xE7\xE3o e estabilidade (quinta justa, 7 semitons).",
    licao3Exemploa: "Por exemplo, a tr\xEDade de",
    licao3ExemploAcorde: "R\xE9 Maior (D)",
    licao3Exemplob: "cont\xE9m as notas:",
    licao3ExemploNotas: "D (t\xF4nica) - F# (ter\xE7a maior) - A (quinta)",
    licao3Tetrades: "T\xE9trades e tens\xF5es:",
    licao3TetradesTexto: "Para criar acordes de MPB e samba, adicionamos uma quarta nota chamada s\xE9tima (7 ou Maj7), ou alteramos graus como a quinta (ex: quinta bemol b5, como em Bb7(b5) / Bbm7(b5)).",
    dica: "DICA:",
    licao3Dica: "O motor de acordes usa essa matem\xE1tica exata (graus e semitons) para calcular as posi\xE7\xF5es na viola caipira. Por isso ela funciona para qualquer afina\xE7\xE3o.",
    licao4Titulo: "4. A Magia das Afina\xE7\xF5es da Viola",
    licao4H: "Cebol\xE3o e afina\xE7\xF5es abertas",
    licao4P1a: "A viola caipira se destaca pelas",
    licao4P1forte: "afina\xE7\xF5es abertas",
    licao4P1b: ". Ao contr\xE1rio do viol\xE3o padr\xE3o, quando voc\xEA rasqueia todas as cordas soltas da viola, voc\xEA j\xE1 ouve um acorde completo.",
    licao4CebolaoRe: "Cebol\xE3o em R\xE9 (A D F# A D):",
    licao4CebolaoReTexto: "Ao rasquear solto, forma o acorde de R\xE9 maior (D). Tem um som aveludado e relaxado. Muito comum nas modas de Ti\xE3o Carreiro.",
    licao4CebolaoMi: "Cebol\xE3o em Mi (B E G# B E):",
    licao4CebolaoMiTexto: "Exatamente 1 tom acima do Cebol\xE3o R\xE9. Forma o acorde de Mi maior (E). \xC9 brilhante e estridente. Exige mais tens\xE3o no bra\xE7o do instrumento.",
    licao4RioAbaixo: "Rio Abaixo (G D G B D):",
    licao4RioAbaixoTexto: "Forma o acorde de Sol maior (G) solto. Uma afina\xE7\xE3o m\xE1gica e extremamente folcl\xF3rica, famosa nos solos de Almir Sater.",
    licao4Transposicao: "A transposi\xE7\xE3o l\xF3gica:",
    licao4TransposicaoTexto: "Como o Cebol\xE3o em Mi \xE9 apenas 2 semitons acima do Cebol\xE3o R\xE9, todas as f\xF4rmas f\xEDsicas de acordes feitas no Cebol\xE3o R\xE9 servem id\xEAnticas para o Cebol\xE3o Mi, por\xE9m soando 1 tom acima.",
    licao5Titulo: "5. Pr\xE1tica: Escala de D\xF3 Maior Passo a Passo",
    licao5H: "Escala de D\xF3 Maior no Cebol\xE3o em R\xE9 (A D F# A D)",
    licao5P1: "A escala maior de D\xF3 (C) possui 8 notas (uma oitava completa): D\xF3, R\xE9, Mi, F\xE1, Sol, L\xE1, Si, D\xF3. N\xE3o possui acidentes (sustenidos ou bem\xF3is).",
    licao5P2a: "Siga a ordem num\xE9rica abaixo de",
    licao5P2forte: "1 a 8",
    licao5P2b: "para tocar a escala de D\xF3 Maior no bra\xE7o da sua viola caipira:",
    licao5ColOrdem: "Ordem",
    licao5ColNota: "Nota",
    licao5ColCorda: "Corda (par)",
    licao5ColCasa: "Casa no bra\xE7o",
    licao5Par: "{n}\xBA par ({nota})",
    licao5Casa: "Casa {n}",
    licao5Solta: "Solta (casa 0)",
    licao5Rodape: "Toque as notas na sequ\xEAncia acima para escutar e fixar a estrutura da escala de D\xF3 Maior no bra\xE7o.",
    licao6Titulo: "6. Teoria: Graus, Nomes e Campos Harm\xF4nicos",
    licao6H: "Por que decorar os nomes e graus?",
    licao6P1: "Muitos m\xFAsicos cometem o erro de decorar apenas a forma f\xEDsica dos acordes (o desenho dos dedos) sem se importar com a teoria musical por tr\xE1s.",
    licao6P2: "A import\xE2ncia de entender a teoria:",
    licao6Graus: "Entendimento de graus (I, II, III...):",
    licao6GrausTexto: "Saber se um acorde \xE9 o primeiro grau (t\xF4nica), o segundo (supert\xF4nica) ou o quinto (dominante) permite entender a fun\xE7\xE3o harm\xF4nica de cada acorde na composi\xE7\xE3o.",
    licao6Campos: "Prepara\xE7\xE3o para campos harm\xF4nicos:",
    licao6CamposTexto: "Em breve estudaremos os campos harm\xF4nicos. Saber de cabe\xE7a a estrutura dos graus permite transpor m\xFAsicas para qualquer tom sem precisar de consulta.",
    licao6Autonomia: "Autonomia no instrumento:",
    licao6AutonomiaTexto: "Memorizar a rela\xE7\xE3o entre notas, graus e nomes \xE9 o que diferencia quem apenas copia cifras de quem realmente compreende e consegue improvisar e criar novos arranjos.",
    foco: "FOCO:",
    licao6Foco: "Dedique tempo para decorar onde est\xE1 cada grau e qual nota representa. Essa base ser\xE1 fundamental para os pr\xF3ximos passos de harmonia avan\xE7ada."
  },
  /* Moldura comum dos documentos (Termos, Privacidade, Agradecimentos). */
  documentos: {
    privTitulo: "Pol\xEDtica de Privacidade | Viola Libre",
    privData: "1 de agosto de 2026",
    privIntro: 'O Viola Libre \xE9 um projeto comunit\xE1rio, sem fins lucrativos e de c\xF3digo aberto. N\xE3o h\xE1 an\xFAncios, n\xE3o h\xE1 rastreadores de publicidade, n\xE3o existe cadastro e nada \xE9 vendido a ningu\xE9m. Esta p\xE1gina descreve, sem rodeios, os dados que existem. Alguns existem, e dizer "n\xE3o coletamos nada" seria mentira.',
    privSec1: "N\xE3o h\xE1 conta nem cadastro",
    priv1a: "Voc\xEA usa o site inteiro sem informar nome, e-mail, telefone ou qualquer dado pessoal. N\xE3o existe tela de cadastro para o p\xFAblico.",
    priv1bAntes: "A \xFAnica exce\xE7\xE3o \xE9 o acesso de",
    priv1bForte: "editor",
    priv1bDepois: ", restrito a quem colabora na curadoria. Quem n\xE3o \xE9 editor nunca passa por autentica\xE7\xE3o.",
    privSec2: "O que fica guardado no seu aparelho",
    priv2a: "A maior parte do que o site memoriza nunca sai do seu navegador. Fica no armazenamento local, e some se voc\xEA limpar os dados do navegador ou trocar de aparelho:",
    priv2i1: "suas cifras favoritas e as categorias que voc\xEA criou;",
    priv2i2: 'a cifra que voc\xEA est\xE1 montando em "Minhas Cifras";',
    priv2i3: "seu instrumento preferido, afina\xE7\xE3o e ordem de exibi\xE7\xE3o das cordas;",
    priv2i4: "a \xFAltima p\xE1gina visitada em cada aba, para voc\xEA voltar de onde parou;",
    priv2i5: "caches tempor\xE1rios de busca, para o site n\xE3o repetir pedidos ao servidor;",
    priv2i6: "o identificador an\xF4nimo descrito no item 3.",
    priv2b: "Nada disso \xE9 publicidade, e nada disso identifica voc\xEA como pessoa.",
    privMicrofone: "O afinador e o treino de escala usam o microfone apenas ap\xF3s sua autoriza\xE7\xE3o. O navegador processa o \xE1udio no pr\xF3prio aparelho, sem fazer grava\xE7\xF5es. \xC1udio, alturas detectadas, resultados e eventos de uso dessas ferramentas ficam no aparelho e nada disso \xE9 enviado a servidores.",
    privSec3: "O identificador an\xF4nimo",
    priv3aAntes: "Para que seus favoritos sobrevivam a um F5 e possam ser reconhecidos pelo servidor, o site gera um",
    priv3aForte: "identificador aleat\xF3rio",
    priv3aDepois: "de 32 caracteres, sorteados por um gerador criptogr\xE1fico, e o guarda no seu navegador.",
    priv3b: "Esse identificador n\xE3o deriva do seu aparelho, do seu IP nem de nada seu: \xE9 um n\xFAmero sorteado. Ele n\xE3o est\xE1 ligado a nome, e-mail ou perfil algum, e n\xE3o permite descobrir quem voc\xEA \xE9. Serve s\xF3 para o servidor saber que dois pedidos vieram do mesmo navegador.",
    priv3c: "Limpar os dados do navegador apaga esse identificador, e com ele o v\xEDnculo entre voc\xEA e os favoritos guardados no servidor.",
    privSec4: "O que o servidor do projeto recebe",
    priv4a: "Algumas a\xE7\xF5es precisam falar com o servidor do Viola Libre. Nesses casos ele recebe:",
    priv4Favoritos: "Favoritos:",
    priv4FavoritosTexto: "a lista de cifras que voc\xEA favoritou, associada ao identificador an\xF4nimo do item 3, que \xE9 o que permite recuper\xE1-la.",
    priv4Acessos: "Contagem de acessos:",
    priv4AcessosTexto: "ao abrir uma cifra, um contador daquela m\xFAsica \xE9 incrementado. \xC9 um n\xFAmero por m\xFAsica, sem liga\xE7\xE3o com quem abriu.",
    priv4Contribuicoes: "Contribui\xE7\xF5es da comunidade:",
    priv4ContribuicoesTexto: "marca\xE7\xF5es de tempo, sequ\xEAncias de acordes salvas e curadoria de posi\xE7\xF5es, quando voc\xEA escolhe envi\xE1-las.",
    priv4b: "Como todo servidor, ele tamb\xE9m registra requisi\xE7\xF5es, inclusive endere\xE7os IP, para funcionar e para se defender de abuso. Esses registros n\xE3o s\xE3o usados para tra\xE7ar perfis nem cruzados com o identificador an\xF4nimo.",
    privSec5: "Servi\xE7os de terceiros",
    priv5a: "O site depende de tr\xEAs servi\xE7os externos. Quando o seu navegador fala com eles, eles veem o seu endere\xE7o IP e aplicam as pr\xF3prias pol\xEDticas, sobre as quais o projeto n\xE3o tem controle:",
    priv5Cloudflare: "Cloudflare:",
    priv5CloudflareTexto: "entrega o site e o protege. Todo o tr\xE1fego passa por ele, ent\xE3o ele v\xEA o seu endere\xE7o IP e registra o acesso do lado do servidor. N\xE3o h\xE1 medidor de audi\xEAncia: nenhum script de estat\xEDsticas \xE9 carregado no seu navegador.",
    priv5YouTube: "YouTube (Google):",
    priv5YouTubeAntes: "os v\xEDdeos das cifras. O script do YouTube \xE9 software propriet\xE1rio e",
    priv5YouTubeForte: "nunca",
    priv5YouTubeDepois: "\xE9 carregado por conta pr\xF3pria: ele s\xF3 entra depois que voc\xEA clica no bot\xE3o que pede essa autoriza\xE7\xE3o, no lugar onde o v\xEDdeo apareceria. Enquanto voc\xEA n\xE3o autorizar, o YouTube n\xE3o \xE9 contatado e nenhuma outra parte do site deixa de funcionar. Depois de autorizado, ele pode gravar cookies e coletar dados conforme a pol\xEDtica de privacidade do Google.",
    priv5GitHub: "GitHub:",
    priv5GitHubTexto: "hospeda os bancos de som usados para tocar os acordes. S\xE3o baixados na primeira vez que voc\xEA pede um som.",
    privSec6: "Buscadores",
    priv6aAntes: "As p\xE1ginas p\xFAblicas do site s\xE3o abertas a buscadores como o Google, para que as cifras possam ser encontradas. Isso \xE9",
    priv6aEnfase: "indexa\xE7\xE3o",
    priv6aDepois: ": o buscador l\xEA as p\xE1ginas p\xFAblicas, exatamente como qualquer visitante faria.",
    priv6b: "N\xE3o \xE9 coleta de dados seus por nossa parte, e nenhum dado de visitante \xE9 enviado a buscadores.",
    privSec7: "Como apagar seus dados",
    priv7Aparelho: "Tudo que est\xE1 no aparelho:",
    priv7AparelhoTexto: "limpe os dados do site no seu navegador. Isso apaga favoritos locais, prefer\xEAncias e o identificador an\xF4nimo.",
    priv7Servidor: "Favoritos no servidor:",
    priv7ServidorTexto: "desfavoritar uma cifra a remove. Para apagar tudo de uma vez, escreva para o contato abaixo informando o identificador an\xF4nimo, que a tela de Favoritos permite exportar.",
    privSec8: "Crian\xE7as",
    priv8a: "O site n\xE3o \xE9 direcionado a crian\xE7as e n\xE3o coleta dados pessoais de ningu\xE9m. Deliberadamente, n\xE3o h\xE1 o que coletar.",
    privSec9: "Contato e transpar\xEAncia",
    priv9a: "D\xFAvidas, pedidos de remo\xE7\xE3o ou corre\xE7\xF5es nesta p\xE1gina:",
    priv9bAntes: "O c\xF3digo-fonte \xE9 aberto. Tudo o que est\xE1 descrito aqui pode ser conferido no",
    priv9bLink: "reposit\xF3rio do projeto",
    priv9bDepois: ", inclusive a lista de servi\xE7os externos, que fica declarada no cabe\xE7alho de seguran\xE7a do site.",
    privSec10: "Altera\xE7\xF5es",
    priv10a: "Esta pol\xEDtica pode mudar conforme o projeto muda. A data da \xFAltima atualiza\xE7\xE3o fica sempre vis\xEDvel ao final desta p\xE1gina.",
    termosTitulo: "Termos de Uso | Viola Libre",
    termosData: "15 de dezembro de 2026",
    termosIntro: "O acesso e o uso do Viola Libre implicam ci\xEAncia e concord\xE2ncia com os termos abaixo. Este \xE9 um documento simples, feito para ser lido, sem letras mi\xFAdas.",
    termosPrevalece: "Vers\xE3o em portugu\xEAs. Esta tradu\xE7\xE3o existe para quem l\xEA em ingl\xEAs; em caso de diverg\xEAncia, prevalece o texto em portugu\xEAs.",
    termosSec1: "Natureza do projeto",
    termos1a: "O Viola Libre \xE9 um projeto comunit\xE1rio, de c\xF3digo aberto (open source) e sem fins lucrativos.",
    termos1b: "N\xE3o h\xE1 an\xFAncios, monetiza\xE7\xE3o ou cobran\xE7a de qualquer tipo, nem agora nem como plano futuro.",
    termos1c: "Seu objetivo \xE9 ser uma ferramenta de teoria musical e visualiza\xE7\xE3o de acordes e cifras para viola caipira e outros instrumentos de corda.",
    termosSec2: "Propriedade de conte\xFAdo",
    termos2a: "O c\xF3digo-fonte, os algoritmos de visualiza\xE7\xE3o, o modelo de dados e as ferramentas de teoria e treino s\xE3o de autoria pr\xF3pria e est\xE3o licenciados como open source, sob a licen\xE7a declarada no",
    termos2Link: "reposit\xF3rio do projeto no GitHub",
    termos2b: "Parte do conte\xFAdo textual, como letras e cifras, pode n\xE3o ser de autoria do site, tendo origem em terceiros ou sido enviada pela pr\xF3pria comunidade de usu\xE1rios.",
    termos2c: "O Viola Libre n\xE3o reivindica propriedade sobre letras de m\xFAsica, que pertencem aos seus respectivos compositores e editoras.",
    termos2d: "O perfil dos artistas usa dados do Wikidata (CC0), textos da Wikipedia (CC BY-SA 4.0) e fotos do Wikimedia Commons, estas com autor e licen\xE7a indicados junto de cada imagem. Esse material mant\xE9m a licen\xE7a de origem.",
    termosSec3: "Notifica\xE7\xE3o e remo\xE7\xE3o",
    termos3a: "Qualquer titular de direitos que identifique conte\xFAdo de sua autoria publicado aqui sem autoriza\xE7\xE3o pode solicitar a remo\xE7\xE3o.",
    termos3b: "O canal de contato para essas solicita\xE7\xF5es \xE9 o e-mail:",
    termos3c: "Nos comprometemos a avaliar e responder \xE0s solicita\xE7\xF5es em prazo razo\xE1vel.",
    termosSec4: "Participa\xE7\xE3o da comunidade",
    termos4a: "Usu\xE1rios podem contribuir com conte\xFAdo, de forma identificada ou an\xF4nima.",
    termos4b: "As contribui\xE7\xF5es ficam sujeitas a modera\xE7\xE3o e podem ser removidas a crit\xE9rio do projeto, especialmente mediante notifica\xE7\xE3o de terceiros.",
    termosSec5: "Isen\xE7\xE3o de responsabilidade",
    termos5a: 'O site \xE9 fornecido "como est\xE1", sem garantia de disponibilidade cont\xEDnua. A infraestrutura \xE9 de capacidade limitada e pode ficar indispon\xEDvel a qualquer momento, sem aviso pr\xE9vio.',
    termos5b: "Tamb\xE9m n\xE3o h\xE1 garantia de precis\xE3o musical ou te\xF3rica das cifras e do conte\xFAdo educacional apresentado.",
    termosSec6: "Privacidade",
    termos6a: "O tratamento de dados \xE9 descrito em documento pr\xF3prio, a",
    termosSec7: "Altera\xE7\xF5es nos termos",
    termos7a: "Estes termos podem ser atualizados a qualquer momento. A data da \xFAltima atualiza\xE7\xE3o fica sempre vis\xEDvel ao final desta p\xE1gina.",
    agradecimentosTitulo: "Agradecimentos | Viola Libre",
    agradecimentosIntro: "O Viola Libre existe por causa de gente que emprestou tempo, ouvido e conhecimento sem pedir nada em troca, e de trabalho aberto que outras pessoas deixaram dispon\xEDvel para quem viesse depois.",
    agradSecAmigos: "Amigos",
    agradErnopolis: ", idealizador do projeto. A fagulha inicial que fez tudo isso acontecer, e que continua contribuindo ativamente para a plataforma.",
    agradNino: ", colaborou e colabora ativamente com a revis\xE3o dos voicings e digita\xE7\xF5es, sanando d\xFAvidas te\xF3ricas e ajudando a refinar musicalmente os algoritmos do projeto.",
    agradListaEmMontagem: "Esta lista continua sendo montada. Quem contribuiu est\xE1 sendo consultado, um a um, sobre querer ou n\xE3o ser nomeado aqui. Ningu\xE9m entra sem ter dito que sim.",
    agradEscrevaPara: "Se voc\xEA contribuiu e quer aparecer (ou prefere n\xE3o aparecer), escreva para",
    agradSecArtistas: "A todos os artistas e compositores",
    agradArtistas1: "Um agradecimento que n\xE3o cabe em lista nenhuma: a todos os artistas e compositores que, de forma generalizada e imensur\xE1vel, moldaram e continuam moldando a cultura e a arte que escrevem a hist\xF3ria da humanidade.",
    agradArtistas2: "A m\xFAsica \xE9 o tempero que d\xE1 sabor \xE0 exist\xEAncia, n\xE3o s\xF3 de paz e amor, mas de todos os efeitos hist\xF3ricos que ela carrega e n\xE3o deixa morrer na lembran\xE7a de cada um. Cada melodia composta, cada verso cantado, cada acorde inventado \xE9 um peda\xE7o de mem\xF3ria coletiva que atravessa gera\xE7\xF5es e mant\xE9m vivo aquilo que os livros sozinhos n\xE3o conseguem preservar.",
    agradArtistas3: "Este projeto existe porque antes dele existiu m\xFAsica. E a m\xFAsica existiu porque algu\xE9m teve a coragem de criar.",
    agradSecProjetos: "Projetos que tornaram isto poss\xEDvel",
    agradProjetosIntro: "O site se apoia em trabalho aberto de outras pessoas:",
    agradSoundfonts: ", os bancos de som que fazem os acordes soarem.",
    agradBase: ", a base sobre a qual a interface foi constru\xEDda.",
    agradIcones: ", os \xEDcones.",
    agradSecAntes: "A quem tocou antes",
    agradAntes: "\xC0 tradi\xE7\xE3o da viola caipira e a quem a manteve viva sem esperar por site nenhum.",
    voltarDica: "Voltar \xE0 \xE1rea de trabalho",
    ultimaAtualizacao: "\xDAltima atualiza\xE7\xE3o: {data}"
  },
  /* Treinador de escalas e escalas duetadas da viola caipira. */
  microfone: {
    ativar: "Ativar microfone",
    pausar: "Pausar microfone",
    requesting: "Aguardando permiss\xE3o do microfone\u2026",
    listening: "Microfone ativo",
    denied: "Permiss\xE3o negada. Confira o acesso ao microfone nas configura\xE7\xF5es do navegador.",
    unavailable: "Microfone indispon\xEDvel. Confira se h\xE1 um microfone conectado e se a p\xE1gina usa uma conex\xE3o segura.",
    ouvir: "Ouvir nota"
  },
  afinador: {
    modo: "Modo do afinador",
    simples: "Simples",
    avancado: "Avan\xE7ado",
    instrumento: "Instrumento",
    afinacao: "Afina\xE7\xE3o",
    escolhaCorda: "Toque numa corda para ouvir a nota. Depois toque a mesma corda no seu instrumento.",
    tocarCorda: "Ouvir a {corda} e afinar",
    ouvindo: "Toque a {corda}",
    aperte: "Aperte a corda",
    afrouxe: "Afrouxe a corda",
    afinada: "Afinada!",
    longe: "Ouvi {nota}. Procure {alvo}.",
    microfoneParado: "Sem microfone, d\xE1 para afinar de ouvido pela nota de refer\xEAncia.",
    jaAfinada: "afinada",
    linhaTitulo: "Varia\xE7\xE3o da nota",
    linhaAria: "Gr\xE1fico do desvio de cada nota, em cents, ao longo do tempo",
    linhaVazia: "Ative o microfone e toque uma corda.",
    legendaReconhecida: "nota reconhecida",
    legendaBruta: "leitura do microfone",
    legendaFora: "leitura descartada",
    agoraChegou: "Microfone",
    agoraVale: "Reconhecida",
    confianca: "{pct}% das leituras",
    nada: "nada",
    escutadas: "Notas escutadas",
    semNotas: "As notas que voc\xEA tocar aparecem aqui.",
    limpar: "Limpar",
    voltarNoTempo: "Ver mais para tr\xE1s",
    referencia: "Refer\xEAncia",
    laDeReferencia: "L\xE1 de refer\xEAncia (A4)",
    ajustePorCorda: "Ajuste por corda",
    ajustePorCordaNota: "Para deixar uma corda mais alta ou mais baixa de prop\xF3sito. O afinador passa a mirar nessa altura.",
    restaurarPadrao: "Voltar ao padr\xE3o",
    diminuir: "Diminuir: {nome}",
    aumentar: "Aumentar: {nome}",
    grossa: "grossa",
    fina: "fina",
    ouvirCorda: "Ouvir a {nome}",
    cordaDoPar: "Corda {nome}: {nota}",
    parUnissono: "As duas cordas deste par t\xEAm a mesma nota. Afine uma de cada vez.",
    foraDoPadrao: "Refer\xEAncia alterada no modo avan\xE7ado: A4 = {la} Hz.",
    foraDoPadraoCorda: "H\xE1 cordas com ajuste pr\xF3prio, feito no modo avan\xE7ado.",
    toqueUmaCorda: "Toque uma corda por vez.",
    corda: "{numero}\xAA \xB7 {nota}",
    cordaAlvo: "Corda alvo",
    automatica: "Autom\xE1tica",
    maisProxima: "Corda mais pr\xF3xima: {corda}",
    hertz: "{valor} Hz",
    cents: "{valor} cents"
  },
  treinoEscala: {
    modo: "Tipo de treino",
    modoPosicoes: "Posi\xE7\xF5es",
    modoTrechos: "Trechos da m\xFAsica",
    modoBraco: "Bra\xE7o inteiro",
    semTrechos: "Trechos da m\xFAsica aparecem quando ela tem timing autom\xE1tico com melodia.",
    bracoCelular: "O bra\xE7o inteiro fica pequeno no celular; as posi\xE7\xF5es mostram um peda\xE7o de cada vez.",
    posicao: "Posi\xE7\xE3o {n} de {total}",
    casas: "Casas {de} a {ate}",
    posicaoAnterior: "Posi\xE7\xE3o anterior",
    proximaPosicao: "Pr\xF3xima posi\xE7\xE3o",
    trecho: "Trecho",
    trechoVoz: "Frase {n} ({tempo})",
    trechoSolo: "{nome} ({tempo})",
    solo: "Solo",
    repete: "aparece {n}x",
    notasDoTrecho: "Notas do trecho",
    ouvirTrecho: "Ouvir trecho",
    proximoTrecho: "Pr\xF3ximo trecho",
    repetir: "Repetir",
    pontos: "Pontos: {n}",
    combo: "Combo x{n}",
    erros: "Erros: {n}",
    tempo: "Tempo: {n} s",
    errou: "Errou ({nota})",
    resultado: "{pontos} pontos \xB7 combo m\xE1ximo x{combo}",
    resultadoDetalhe: "{acertos} acertos \xB7 {erros} erros \xB7 {pulos} puladas \xB7 {tempo} s",
    inverterBraco: "Inverter cordas",
    inverterBracoDica: "Troca a corda grave e a aguda de lugar s\xF3 neste bra\xE7o",
    titulo: "Treinar escala",
    semTom: "O treino fica dispon\xEDvel quando o tom da m\xFAsica \xE9 identificado.",
    tomAfinacao: "{tom} \xB7 {afinacao}",
    maior: "Maior",
    menor: "Menor natural",
    pentatonica: "Pentat\xF4nica",
    ordem: "Ordem das notas",
    ascending: "Ascendente",
    descending: "Descendente",
    random: "Aleat\xF3ria",
    alvo: "Nota alvo: {nota} ({atual}/{total})",
    concluido: "Exerc\xEDcio conclu\xEDdo",
    braco: "Bra\xE7o do instrumento at\xE9 a casa 12",
    alvoBraco: "Nota alvo. ",
    cordaBraco: "Corda {numero}: ",
    proxima: "Pr\xF3xima nota",
    reiniciar: "Reiniciar"
  },
  treinos: {
    titulo: "Treinador de Escalas e Intervalos",
    tipoDeEscala: "Tipo de Escala:",
    visualizarPor: "Visualizar por:",
    porNotas: "Notas",
    porGraus: "Graus",
    notasRotulo: "Notas:",
    comoEstudar: "Como estudar as escalas:",
    passo1a: "Identifique as notas vermelhas no bra\xE7o: elas s\xE3o a",
    passo1forte: "Fundamental (Root)",
    passo1b: "da escala.",
    passo2: "Pratique tocando as notas na sequ\xEAncia da esquerda para a direita (subindo o tom) para memorizar a f\xF4rma visual da escala no instrumento.",
    passo3a: "Alterne a visualiza\xE7\xE3o para",
    passo3forte: "Graus",
    passo3b: "para entender a rela\xE7\xE3o intervalar (t\xF4nica, ter\xE7a, quinta, s\xE9tima e assim por diante), que \xE9 a chave para compor e solar.",
    duetosTitulo: "Escalas Duetadas na Viola Caipira",
    duetosTom: "Tom de Refer\xEAncia:",
    duetosPonteio: "Demonstra\xE7\xE3o de Ponteio:",
    duetosPosicoes: "Posi\xE7\xF5es da Escala Duetada:"
  },
  /* A folha de impressão: layout em colunas, tipografia e edição do texto antes do papel. */
  impressao: {
    carregando: "Carregando cifra\u2026",
    erro: "N\xE3o foi poss\xEDvel carregar esta cifra para impress\xE3o.",
    voltarACifra: "\u2190 Voltar para a cifra",
    voltar: "Voltar",
    voltarDica: "Voltar para a cifra",
    baixarTxt: "Baixar .txt",
    baixarDica: "Baixar a cifra como arquivo de texto",
    imprimir: "Imprimir",
    imprimirDica: "Abrir a caixa de impress\xE3o",
    personalizar: "Personalizar folha",
    layout: "Layout",
    umaColuna: "1 coluna",
    duasColunas: "2 colunas",
    tresColunas: "3 colunas",
    tresColunasNota: "Em 3 colunas as linhas ficam curtas: fonte entre 8 e 10px costuma caber sem quebrar.",
    espacoColunas: "Espa\xE7o entre colunas",
    ajustes: "Ajustes",
    fecharAjustes: "Fechar",
    duasColunasNotaA: "Cada coluna enche at\xE9 o fim antes de passar para a seguinte, e o que n\xE3o couber na folha desce para a pr\xF3xima. Em",
    duasColunasNotaB: "d\xE1 para mover um trecho de coluna \xE0 m\xE3o.",
    incluirTabs: "Incluir tablaturas",
    formasNoTopo: "Formas dos acordes no topo",
    acordesEmPreto: "Acordes em preto",
    tipografia: "Tipografia",
    fonteProporcional: "Fonte proporcional (cabe mais)",
    fonte: "Fonte",
    fonteAria: "Tamanho da fonte",
    entrelinha: "Entrelinha",
    margemExtra: "Margem extra",
    musica: "M\xFAsica",
    tom: "Tom",
    abaixarMeioTom: "Abaixar meio tom",
    subirMeioTom: "Subir meio tom",
    instrumento: "Instrumento",
    afinacao: "Afina\xE7\xE3o",
    posTab: "Pos. tab",
    conteudo: "Conte\xFAdo",
    proximaColuna: "Pr\xF3xima coluna",
    proximaColunaDica: "Manda a linha, e o que vem depois dela, para a coluna ao lado.",
    puxarParaTras: "Puxar para tr\xE1s",
    puxarParaTrasDica: "Traz a primeira linha da coluna de volta para a anterior, at\xE9 onde a margem do papel aguentar.",
    proximaPagina: "Pr\xF3xima p\xE1gina",
    proximaPaginaDica: "Come\xE7a uma folha nova a partir desta linha.",
    cliqueNumaLinha: "Clique numa linha\u2026",
    tirarMarcas: "Tirar as {n} marca(s)",
    editarTexto: "Editar o texto",
    editarTextoDica: "Apagar trechos, juntar linhas, tirar o que n\xE3o interessa",
    textoEditadoAviso: "Texto editado \xE0 m\xE3o: o tom e as tabs est\xE3o congelados como estavam.",
    voltarTextoOriginal: "\u21BA Voltar ao texto original",
    restaurarPadrao: "\u21BA Restaurar padr\xE3o",
    formaAnterior: "Forma anterior",
    formaProxima: "Pr\xF3xima forma",
    editarForma: "Editar a forma no bra\xE7o",
    rodapeSite: "violalibre.com.br",
    dialogoTitulo: "Editar o texto da folha",
    dialogoNota: "Apague o que n\xE3o for tocar. As linhas de acorde continuam sendo reconhecidas pela posi\xE7\xE3o: mantenha o acorde sobre a s\xEDlaba, com espa\xE7os.",
    dialogoAria: "Texto da cifra",
    aplicar: "Aplicar"
  },
  /* O editor de timing: estrutura, alinhamento da letra, loops e a timeline. */
  timing: {
    opcional: "(opcional)",
    opcionalCurto: "(opc.)",
    secIntro: "Intro",
    secVerso: "Verso",
    secPreRefrao: "Pr\xE9-Refr\xE3o",
    secRefrao: "Refr\xE3o",
    secPonte: "Ponte",
    secSolo: "Solo",
    secInstrumental: "Instrumental",
    secFinal: "Final",
    secCoda: "Coda",
    secOutro: "Outro",
    chipPreRef: "Pr\xE9-Ref",
    chipInstr: "Instr.",
    midiaPlaceholder: "YouTube ou link de \xE1udio...",
    referenciaDeMidia: "Refer\xEAncia de m\xEDdia",
    abrirMidia: "Abrir m\xEDdia \u2197",
    bpm: "BPM",
    apelido: "Apelido",
    apelidoPlaceholder: "An\xF4nimo",
    exportarJson: "\u2B07 Exportar JSON",
    importarJson: "\u2B06 Importar JSON",
    estrutura: "Estrutura",
    estruturaDica: "Marcar trechos estruturais (Intro, Verso, Refr\xE3o\u2026) em tempo real",
    alinharLetra: "Alinhar letra",
    alinharLetraDica: "Alinhar cada linha de letra ao \xE1udio (timing sequencial)",
    vincularTexto: "Vincular texto",
    vincularTextoDica: "Vincular cada se\xE7\xE3o marcada (Intro, Verso\u2026) ao intervalo de linhas correspondente",
    testarRolagem: "Testar rolagem",
    testarRolagemDica: "Testar a rolagem autom\xE1tica usando as regions atuais (em mem\xF3ria, sem precisar salvar)",
    testarRolagemBotao: "\u{1F50D} Testar rolagem",
    retomar: "\u21A9 Retomar",
    retomarDica: "Retomar o Modo Guiado de onde parou",
    precisaDeMidia: "Insira um link de \xE1udio/v\xEDdeo antes de usar o Modo Guiado.",
    semLinhasDeLetra: "Nenhuma linha de letra detectada na cifra.",
    trechosVinculados: "Trechos vinculados",
    revincular: "\u{1F501} Revincular",
    removerVinculo: "\u2715 Remover v\xEDnculo",
    removerVinculoDica: "Remove s\xF3 o v\xEDnculo com o texto: a se\xE7\xE3o continua marcada no tempo",
    nomeDoTrecho: "Nome do trecho",
    duracao: "Dura\xE7\xE3o",
    duracaoDica: "Dura\xE7\xE3o em segundos",
    tempoPlaceholder: "m:ss",
    inicio: "In\xEDcio",
    fim: "Fim",
    arrasteNaRegua: "\u{1F4A1} Arraste na r\xE9gua abaixo pra preencher in\xEDcio/fim",
    adicionarTrecho: "\u2713 Adicionar Trecho",
    qualDestino: "Qual destino?",
    destinoAtual: "atual",
    vincularDestino: "Vincular destino",
    removerVinculoCurto: "\u2715 remover v\xEDnculo",
    marcarOcorrencia: "Marcar mais uma ocorr\xEAncia desta repeti\xE7\xE3o no \xE1udio",
    marcacoesDeLetra: "Marca\xE7\xF5es de letra",
    frase: "Frase",
    loop: "Loop",
    inicioSelecionado: "In\xEDcio selecionado",
    selecionado: "Selecionado",
    editandoTexto: "\u270E Editando texto da cifra",
    editarTexto: "\u270E Editar texto",
    editarTextoDica: "Editar o texto da cifra diretamente",
    salvar: "\u2713 Salvar",
    cancelarX: "\u2715 Cancelar",
    confirmar: "\u2713 Confirmar",
    modoTeste: "Modo teste ativo: timing injetado no auto-scroll",
    parar: "\u23F9 Parar",
    contribuicaoSalva: "\u2705 Contribui\xE7\xE3o salva!",
    codigoDeEdicao: "C\xF3digo de edi\xE7\xE3o:",
    verContribuicoes: "Ver contribui\xE7\xF5es da comunidade",
    semContribuicoes: "Nenhuma contribui\xE7\xE3o ainda. Seja o primeiro!",
    usarEste: "Usar este",
    revisar: "Revisar",
    automaticoNaoRevisado: "Autom\xE1tico \xB7 n\xE3o revisado",
    revisado: "Revisado",
    umaFrase: "1 frase",
    totalFrases: "{total} frases",
    revisandoAutomatico: "Revisando o timing autom\xE1tico: ou\xE7a, ajuste as frases que estiverem fora e envie.",
    semDedilhado: "sem dedilhado",
    revisaoSemDedilhado: "A reprodu\xE7\xE3o pula os trechos de dedilhado. Os tempos exibidos descontam esses trechos.",
    cancelarRevisao: "Cancelar revis\xE3o",
    editarMinha: "\u270F\uFE0F Editar minha contribui\xE7\xE3o",
    timelinePrecisaDeMidia: "Adicione m\xEDdia para usar a timeline",
    marcarRepeticao: "Marcar repeti\xE7\xE3o desta se\xE7\xE3o no \xE1udio",
    modificarTrecho: "Modificar este trecho",
    reiniciar: "Reiniciar",
    play: "Play",
    pausar: "Pausar",
    ampliar: "Ampliar",
    reduzir: "Reduzir",
    verTudo: "Ver tudo",
    reclassificarMenu: "\u{1F3F7} Reclassificar como\u2026",
    converterLoopMenu: "\u{1F501} Converter em Loop\u2026",
    reclassificarTitulo: "Reclassificar como",
    converterLoopTitulo: "Converter em Loop",
    repeticoesEsperadas: "Repeti\xE7\xF5es esperadas:",
    fechar: "Fechar",
    ouvir: "\u25B6 Ouvir",
    reatribuirLinhas: "\u{1F501} Reatribuir linhas",
    guiadoMarcar: "\u23CE marcar",
    guiadoVoltar: "\u232B Voltar",
    guiadoSair: "\u2715 Sair",
    guiadoJaMarcado: "Trecho j\xE1 marcado",
    guiadoPular: "\u2190 Pular, j\xE1 est\xE1 marcado",
    guiadoEstruturaTitulo: "Modo Guiado: Estrutura",
    guiadoIntroA: "A m\xFAsica tem uma",
    guiadoIntroForte: "introdu\xE7\xE3o instrumental",
    guiadoIntroB: "antes da letra come\xE7ar?",
    guiadoSimIntro: "\u2713 Sim, tem intro",
    guiadoNao: "\u2717 N\xE3o",
    guiadoCancelarModo: "Cancelar modo guiado",
    guiadoProximoTrecho: "Pr\xF3ximo trecho",
    guiadoQualProximo: "Qual \xE9 o pr\xF3ximo trecho da m\xFAsica?",
    guiadoDesfazer: "\u232B Voltar, desfazer \xFAltimo trecho",
    guiadoFinalizar: "\u2713 Finalizar m\xFAsica",
    guiadoAlinharConcluido: "Alinhar letra: conclu\xEDdo",
    guiadoFimDaLetra: "Chegou ao fim da letra da cifra. Todas as linhas foram alinhadas ao \xE1udio.",
    guiadoVoltarAoEditor: "\u2713 Finalizar e voltar ao editor",
    vincularSemSecoes: "Nenhuma se\xE7\xE3o marcada ainda. Rode o Modo Guiado de Estrutura primeiro.",
    vincularFechar: "\u2715 Fechar",
    vincularOuvir: "\u25B6 Ouvir este trecho",
    vincularPular: "\u21A9 Pular por enquanto",
    loopMarcarRepeticao: "Marcar repeti\xE7\xE3o",
    loopPosicioneA: "Posicione no in\xEDcio e pressione",
    loopPosicioneB: "para marcar",
    loopMarcarFim: "\u23CE marcar fim",
    loopCancelarInicio: "\u232B Cancelar in\xEDcio"
  },
  /* Tirando de ouvido: análise de tom, pool de notas e o sequenciador de melodia. */
  ouvido: {
    titulo: "Tirando de Ouvido",
    analiseTitulo: "An\xE1lise de Tom & Harmonia",
    passo1: "\u2460 Clique notas no bra\xE7o",
    passo1b: "\u2192 detec\xE7\xE3o autom\xE1tica de notas",
    passo2: "\u2461 Tom sugerido aparece",
    passo2b: "\u2192 clique para confirmar a escala",
    passo3: "\u2462 Veja os acordes",
    passo3b: "que cabem naquele tom",
    add: "+ Add",
    carregarAudio: "Carregar Arquivo de \xC1udio:",
    presetsDeTreino: "Presets de Treino:",
    presetDica: "Carregar melodia de Anuncia\xE7\xE3o de Alceu Valen\xE7a a 109 BPM",
    velocidade: "Velocidade:",
    arquivoAtivo: "Arquivo ativo:",
    tempoPadraoA: "O tempo padr\xE3o de",
    tempoPadraoMusica: '"Anuncia\xE7\xE3o"',
    tempoPadraoBpm: "109 BPM",
    tempoPadraoFaixa: "195 BPM a 200 BPM",
    abrirEditor: "\u{1F3B5} Abrir Editor de Melodia",
    apagarUltima: "Apagar \xDAltima",
    limpar: "Limpar",
    poolVazio: "Nenhuma nota no pool. Toque no bra\xE7o ou adicione acordes acima.",
    acordesAdicionados: "Acordes Adicionados:",
    semAcordes: "Nenhum acorde adicionado ainda.",
    sugestaoDeTom: "Sugest\xE3o de Tom:",
    cliqueParaConfirmar: "clique para confirmar escala",
    adicioneNotas: "Adicione notas no bra\xE7o ou insira acordes ao lado para ver os tons correspondentes.",
    acordesNoTom: "Acordes no tom:",
    escalaVisivel: "Escala vis\xEDvel no bra\xE7o \u2022 Acordes listados abaixo",
    modulacao: "Poss\xEDvel Modula\xE7\xE3o / Fus\xE3o de Tons:",
    modulacaoTexto: "Como nenhuma escala cobre 100% das notas inseridas sozinha, a m\xFAsica pode transitar entre os seguintes tons:",
    acordesDiatonicos: "Acordes Diat\xF4nicos:",
    monteMelodia: "Monte uma melodia para ver sugest\xF5es de acordes harmonizados.",
    semNotaCompartilhada: "Nenhuma nota compartilhada",
    editorTitulo: "Sequenciador & Editor de Melodia",
    acopladoNoRodape: "Acoplado no Rodap\xE9",
    redimensionar: "Arraste para redimensionar a altura do editor",
    fecharEditor: "Fechar Editor",
    acordesDoTom: "Acordes do Tom",
    outrosDoPool: "Outros do Pool",
    nenhumaNotaSelecionada: "Nenhuma nota selecionada",
    cordaPar: "Corda/Par:",
    traste: "Traste:",
    duracao: "Dura\xE7\xE3o:",
    dur14: "1/4 tempo",
    dur12: "1/2 tempo",
    dur1: "1 tempo",
    dur2: "2 tempos",
    dur4: "4 tempos",
    acordeRotulo: "Acorde:",
    notaRotulo: "Nota:",
    passoRotulo: "Passo:",
    harmonizarDica: "Tenta ajustar a melhor sequ\xEAncia de acordes diat\xF4nicos usando heur\xEDstica",
    tomDeReferencia: "Tom de Refer\xEAncia:",
    estiloDeProgressao: "Estilo de Progress\xE3o:",
    estiloPop: "Popular / Tradicional (tr\xEDades)",
    estiloJazz: "Jazz / Bossa Nova (t\xE9trades)",
    compasso: "Compasso (R\xE9gua):",
    ritmicaDosAcordes: "R\xEDtmica dos Acordes:",
    ritmoCadaTempo: "A cada tempo (1/1)",
    ritmoCada2: "A cada 2 tempos (1/2)",
    ritmoCadaCompasso: "A cada compasso (compasso cheio)",
    ritmoSoMudanca: "Apenas na mudan\xE7a de acorde",
    ritmoManual: "Manual (desativado, s\xF3 r\xF3tulos)",
    harmonizar: "\u26A1 Harmonizar",
    addAoPool: "\u{1F4E5} Add ao Pool",
    addAoPoolDica: "Adiciona todos os acordes gerados na melodia ao pool global da m\xFAsica",
    limparEditor: "\u{1F5D1} Limpar",
    timeline: "Timeline:",
    rolarEsq: "\u25C0 Rolar",
    rolarDir: "Rolar \u25B6",
    rolarEsqDica: "Rolagem lenta para esquerda (segure)",
    rolarDirDica: "Rolagem lenta para direita (segure)",
    tecladoMidi: "Teclado MIDI:",
    agudosMais: "\u25B2 Agudos",
    agudosMenos: "\u25BC Agudos",
    gravesMenos: "\u25BC Graves",
    gravesMais: "\u25B2 Graves",
    expandirAgudos: "Expandir agudos (+3 notas acima)",
    reduzirAgudos: "Reduzir agudos (-3 notas acima)",
    expandirGraves: "Expandir graves (+3 notas abaixo)",
    reduzirGraves: "Reduzir graves (-3 notas abaixo)",
    resetRange: "\u21BA Reset",
    resetRangeDica: "Resetar range do teclado MIDI para o padr\xE3o",
    foqueAqui: "Foque aqui para usar atalhos do teclado (Delete, \u2190/\u2192, +/-, D)",
    semNotas: "Nenhuma nota tocada. Toque no bra\xE7o acima para construir a melodia passo a passo.",
    nota: "Nota",
    duplicarNota: "Duplicar Nota",
    transporMais: "Transpor +1",
    transporMenos: "Transpor -1",
    excluirNota: "Excluir Nota",
    addNotaAoPasso: "Add Nota ao Passo",
    duplicarPasso: "Duplicar Passo",
    moverPassoEsq: "Mover Passo Esq.",
    moverPassoDir: "Mover Passo Dir.",
    excluirPasso: "Excluir Passo",
    moverNotaEsq: "Mover Nota para Esquerda",
    moverNotaDir: "Mover Nota para Direita",
    transporMaisDica: "Transpor +1 Semitom",
    transporMenosDica: "Transpor -1 Semitom",
    duplicarNotaDica: "Duplicar Nota",
    excluirNotaDica: "Excluir Nota",
    moverPassoEsqDica: "Mover Passo para Esquerda",
    moverPassoDirDica: "Mover Passo para Direita",
    addNotaAoPassoDica: "Adicionar Nota ao Passo (Acorde)",
    duplicarPassoDica: "Duplicar Passo Inteiro",
    excluirPassoDica: "Excluir Passo Inteiro",
    diminuirDuracao: "Diminuir dura\xE7\xE3o (-1/4 tempo)",
    aumentarDuracao: "Aumentar dura\xE7\xE3o (+1/4 tempo)",
    arrastarNota: "Arraste para mover no tempo ou transpor",
    acoesDaNota: "A\xE7\xF5es da Nota",
    bpmAria: "Andamento em BPM",
    desfazer: "Desfazer a\xE7\xE3o (Ctrl+Z)",
    refazer: "Refazer a\xE7\xE3o (Ctrl+Y)",
    reiniciar: "Reiniciar da primeira nota",
    painelHarmonizacao: "Painel de Harmoniza\xE7\xE3o e Gera\xE7\xE3o de Acordes",
    tempoRotulo: "Tempo:"
  },
  /* O que o MOTOR devolve como descritor, escrito por extenso. Ver `src/i18n/musica.ts`. */
  musica: {
    modoJonio: "j\xF4nio",
    modoDorico: "d\xF3rico",
    modoFrigio: "fr\xEDgio",
    modoLidio: "l\xEDdio",
    modoMixolidio: "mixol\xEDdio",
    modoEolio: "e\xF3lio",
    modoLocrio: "l\xF3crio",
    sinalCadencia: "cad\xEAncia V\u2192I tocada ({a} \u2192 {b})",
    sinalTerminaEm: "repouso: a m\xFAsica termina em {acorde}",
    sinalDominanteAparece: "o dominante do tom aparece ({acorde})",
    sinalComecaEm: "abertura: a m\xFAsica come\xE7a em {acorde}",
    sinalTonicaAparece: "o acorde de t\xF4nica aparece {vezes}x em {total}",
    detSubV: "subV, resolve em {alvo}",
    detToniciza: "toniciza {grau}",
    detDominanteDoDominante: "dominante do dominante, aponta {alvo}",
    detDominanteSeguinte: "dominante do dominante",
    detDimNotaComum: "diminuto de nota comum, gira em torno de {grau}",
    detDimMeioTom: "diminuto, sobe meio tom para {grau}",
    detDimNotaComumSemGrau: "diminuto de nota comum",
    detDimMeioTomSemGrau: "diminuto, sobe meio tom",
    detIiDeIIV: "ii de um ii-V para {grau}",
    detIiDeIIVSemGrau: "ii de um ii-V para o tom",
    detIv7Blues: "IV com s\xE9tima, a subdominante de blues",
    detParaleloMaior: "vem do paralelo maior",
    detParaleloMenor: "vem do paralelo menor",
    detMenorSextaMaior: "vem do menor com sexta maior",
    detTonicizacao: "{como} de {tom}, {distancia}",
    comoVDe: "V de {grau}",
    comoDominante: "dominante",
    comoIv7: "IV7",
    comoEmprestado: "emprestado",
    distMesma: "mesma t\xF4nica",
    distMeioTomAcima: "meio tom acima",
    distMeioTomAbaixo: "meio tom abaixo",
    distUmTomAcima: "um tom acima",
    distUmTomAbaixo: "um tom abaixo",
    distTercaMenorAcima: "uma ter\xE7a menor acima",
    distTercaMenorAbaixo: "uma ter\xE7a menor abaixo",
    distTercaMaiorAcima: "uma ter\xE7a maior acima",
    distTercaMaiorAbaixo: "uma ter\xE7a maior abaixo",
    distQuartaAcima: "uma quarta acima",
    distQuartaAbaixo: "uma quarta abaixo",
    distTritonoAcima: "um tr\xEDtono acima",
    distTritonoAbaixo: "um tr\xEDtono abaixo",
    descOriginal: "Original: {tom}",
    descTalvez: "Talvez {tom}{ou}",
    descProvavelmente: "Provavelmente {tom}{ou}, muda de tom ao longo da m\xFAsica",
    descOu: " ou {alternativas}",
    mudaDeTom: "A m\xFAsica muda de tom ao longo dela"
  },
  artista: {
    perfilAria: "Perfil de {artista}",
    fotoAlt: "Foto de {artista}",
    fotoDe: "Foto:",
    dominioPublico: "dom\xEDnio p\xFAblico",
    recortada: "(recortada)",
    ampliarFoto: "Ver a foto de {artista} inteira",
    umaMusica: "{n} m\xFAsica",
    nMusicas: "{n} m\xFAsicas",
    nVersoes: "{n} vers\xF5es",
    resumoDe: "Texto da",
    dadosDe: "Dados do",
    inicio: "Nascimento ou forma\xE7\xE3o",
    origem: "Origem",
    integrantes: "Integrantes",
    links: "Links oficiais",
    buscaVazia: 'Nenhuma m\xFAsica encontrada com "{busca}"'
  },
  lista: {
    nenhumaCifraDoArtista: "Nenhuma cifra encontrada para este artista.",
    anterior: "Anterior",
    proxima: "Pr\xF3xima",
    musicaAnterior: "M\xFAsica anterior da lista",
    musicaProxima: "Pr\xF3xima m\xFAsica da lista",
    anteriorTitulo: "Anterior: {titulo}",
    proximaTitulo: "Pr\xF3xima: {titulo}",
    voltarPara: "Voltar para {nome}",
    navegacaoAria: "Navega\xE7\xE3o da lista {nome}",
    posicaoAria: "{nome} \xB7 {posicao} de {total}",
    musicasDe: "M\xFAsicas de {artista}",
    explorar: "Explorar",
    explorarDica: "Explorar todo o acervo",
    voltarDica: "Voltar para a p\xE1gina anterior",
    carregandoMusicas: "Carregando m\xFAsicas...",
    buscarMusicaAria: "Buscar m\xFAsica deste artista",
    buscarMusicaPlaceholder: "Buscar m\xFAsica deste artista...",
    ordemAlfabetica: "De A a Z",
    maisVisualizadas: "Mais vistas",
    maisCurtidas: "Mais curtidas",
    estatisticasIlustrativas: "Estat\xEDsticas ilustrativas: o ranking oficial por artista ainda n\xE3o existe no servidor",
    maisPopulares: "Mais populares"
  },
  preferencias: {
    temas: "Temas",
    temasTitulo: "Tema do celular",
    temasNota: "Vale s\xF3 no celular; o computador continua com o visual cl\xE1ssico. Fica guardado neste navegador.",
    tema_cordel: "Cordel",
    tema_cordelNota: "Xilogravura que muda com a hora e com o seu instrumento",
    tema_ceu: "C\xE9u do hor\xE1rio",
    tema_ceuNota: "Muda conforme a hora do aparelho",
    tema_cordas: "Cordas vivas",
    tema_cordasNota: "Vibram quando voc\xEA toca na tela",
    tema_classico: "Cl\xE1ssico",
    tema_classicoNota: "O visual original do site",
    titulo: "Prefer\xEAncias",
    intro: "Tudo o que este site guarda sobre voc\xEA fica nesta p\xE1gina, e fica s\xF3 neste navegador. N\xE3o h\xE1 cadastro, n\xE3o h\xE1 conta e nada disso viaja para o servidor. Limpar os dados do site zera todas as escolhas abaixo.",
    categorias: "Categorias",
    grupoGeral: "Geral",
    grupoDesempenho: "Desempenho e movimento",
    youtubeTitulo: "V\xEDdeos do YouTube",
    instrumentoTitulo: "Instrumento",
    instrumentoNota: "O instrumento com que o site abre. Trocar aqui vale a partir de agora; dentro de cada tela voc\xEA continua podendo experimentar outro sem mudar esta escolha.",
    idiomaTitulo: "Idioma",
    exibicaoTitulo: "Exibi\xE7\xE3o das cifras",
    notacaoTitulo: "Nota\xE7\xE3o dos acordes",
    cordasTitulo: "Ordem das cordas",
    cordasPadrao: "Padr\xE3o",
    cordasPadraoNota: "Corda grave no topo",
    cordasInvertida: "Invertida",
    cordasInvertidaNota: "Corda aguda no topo",
    cordasNota: "Cada lugar tem a sua ordem; trocar uma n\xE3o muda as outras.",
    cordasAcordes: "Diagramas de acorde da cifra",
    cordasBraco: "Bra\xE7o do treino de escala",
    cordasEditor: "Editor de acorde (l\xE1pis)",
    rotuloTitulo: "Acordes no painel guiado",
    rotuloNome: "Nome",
    rotuloGrau: "Grau",
    rotuloNota: "Com grau, o painel do treino escreve cada acorde pela fun\xE7\xE3o no tom (I, IV, V7), com o nome pequeno embaixo. A cifra continua com os nomes.",
    desempenhoTitulo: "Desempenho",
    desempenhoNota: "Janelas, folhas e a rolagem autom\xE1tica se movem com anima\xE7\xE3o. Em aparelho mais fraco, o modo desempenho troca o movimento por mudan\xE7a direta, que pesa menos.",
    animacoesLigadas: "Anima\xE7\xF5es",
    animacoesLigadasNota: "Movimento suave",
    modoDesempenho: "Modo desempenho",
    modoDesempenhoNota: "Sem anima\xE7\xF5es",
    desempenhoSistema: "Seu aparelho est\xE1 pedindo menos movimento, ent\xE3o as anima\xE7\xF5es j\xE1 est\xE3o desligadas aqui, qualquer que seja a escolha acima.",
    movimentoTitulo: "Movimento",
    movimentoNota: "Para quem passa mal com movimento na tela. Reduzir troca deslizes e rolagens suaves por mudan\xE7as diretas, e as barras de progresso enchem em blocos em vez de correr.",
    movimentoNormal: "Normal",
    movimentoNormalNota: "Com deslizes",
    movimentoReduzido: "Reduzir movimento",
    movimentoReduzidoNota: "Mudan\xE7a direta",
    terceirosTitulo: "Servi\xE7os de terceiros",
    terceirosNota: "Este site n\xE3o carrega c\xF3digo de terceiros por conta pr\xF3pria. Quando um recurso depende de software que n\xE3o \xE9 livre, ele fica desligado at\xE9 voc\xEA ligar, e a chave continua sua depois disso.",
    interfaceTitulo: "Tela da cifra",
    interfaceNota: "Onde ficam o painel, o reprodutor e o v\xEDdeo. Tamb\xE9m d\xE1 para mudar na pr\xF3pria cifra, pelo pin e pelo bot\xE3o de mover o painel.",
    interfaceNotaCelular: "O tamanho do desenho que abre quando voc\xEA toca num acorde da letra.",
    interfacePainel: "Painel de ferramentas",
    interfaceEsquerda: "\xC0 esquerda",
    interfaceCima: "Em cima",
    interfaceDireita: "\xC0 direita",
    interfaceReprodutor: "Reprodutor",
    interfaceVideo: "V\xEDdeo",
    interfaceFlutuante: "Flutuante",
    interfaceFixo: "Fixo na coluna",
    interfaceCardAcorde: "Card de acorde (ao passar o mouse)",
    interfaceCardAcordeToque: "Card de acorde (ao tocar no acorde)",
    interfaceAcordes: "Acordes sincronizados",
    interfaceMostrar: "Mostrar",
    interfaceOcultar: "Ocultar",
    interfaceColunaNota: "O modo fixo s\xF3 vale em telas largas, onde a coluna da direita cabe. Nas estreitas, reprodutor e v\xEDdeo flutuam.",
    interfaceRestaurar: "Restaurar configura\xE7\xF5es de interface",
    interfaceRestaurarConfirmar: "Confirmar restaura\xE7\xE3o",
    interfaceRestaurarAviso: "Volta posi\xE7\xF5es, se\xE7\xF5es recolhidas, janela do v\xEDdeo e avisos dispensados ao padr\xE3o. Favoritos, cifras e o resto das prefer\xEAncias ficam.",
    interfaceRestaurado: "Pronto: a interface voltou ao padr\xE3o.",
    interfaceCancelar: "Cancelar",
    voltar: "\u2190 Voltar",
    voltarDica: "Voltar \xE0 \xE1rea de trabalho"
  },
  youtube: {
    rolagemTitulo: "Rolagem precisa",
    rolagemPorQueAntes: "Para acertar o ritmo da rolagem, o site precisa saber a",
    rolagemPorQueDepois: "Hoje o \xFAnico jeito de descobrir isso \xE9 abrir um player do YouTube escondido e perguntar a ele.",
    rolagemDuracaoForte: "dura\xE7\xE3o real da grava\xE7\xE3o",
    rolagemCustoAntes: "Isso carrega",
    rolagemCustoForte: "JavaScript n\xE3o-livre",
    rolagemCustoDepois: "do YouTube e entrega ao Google o seu IP e qual v\xEDdeo est\xE1 sendo consultado. Se voc\xEA recusar, a rolagem continua funcionando: ela deduz o tempo pelo BPM da cifra, com menos precis\xE3o.",
    rolagemLembrada: "Sua resposta fica lembrada neste navegador e pode ser trocada nas Prefer\xEAncias.",
    rolagemNao: "N\xE3o, seguir pelo BPM",
    rolagemSim: "Sim, usar a rolagem precisa",
    gateForte: "JavaScript n\xE3o-livre.",
    gateCurto: "O player do YouTube depende de um script de terceiros.",
    gateLongo: "O player do YouTube depende de um script de terceiros. Ele n\xE3o \xE9 carregado sem o seu consentimento, e o resto do site funciona normalmente sem ele.",
    gateBotao: "Carregar o player do YouTube",
    gateLembrada: "A escolha fica lembrada neste navegador.",
    gateMudar: "Mudar nas Prefer\xEAncias",
    chaveAria: "Autorizar o JavaScript n\xE3o-livre do YouTube",
    chaveSim: "SIM",
    chaveNao: "N\xC3O",
    estadoAutorizado: "JavaScript do YouTube: autorizado",
    estadoBloqueado: "JavaScript do YouTube: bloqueado",
    legendaNaoPerguntado: "Ningu\xE9m perguntou ainda, e nada foi carregado. A chave liga na primeira vez que voc\xEA pedir um v\xEDdeo, ou aqui mesmo, agora.",
    legendaSim: "O player pode carregar. Desligar vale a partir do pr\xF3ximo v\xEDdeo; recarregue a p\xE1gina para tirar da mem\xF3ria o script j\xE1 baixado.",
    legendaNao: "O script do YouTube n\xE3o \xE9 carregado, e o site n\xE3o perde nada al\xE9m do player: a rolagem autom\xE1tica deduz o tempo pelo BPM da cifra."
  },
  desktop: {
    artistasEmAlta: "Artistas em alta",
    creditoDasFotos: "O autor e a licen\xE7a de cada foto est\xE3o na p\xE1gina do artista.",
    emAltaFalhou: "N\xE3o deu para carregar agora.",
    emObras: "em obras",
    explorarCifras: "Explorar Cifras",
    mashups: "Mashups",
    buscarTitulo: "Buscar cifras",
    buscarDica: "Buscar",
    abaArtistas: "Artistas",
    abaMusicas: "M\xFAsicas",
    placeholderArtista: "Nome do artista...",
    placeholderMusica: "Nome da m\xFAsica...",
    ariaBuscarArtista: "Buscar artista",
    ariaBuscarMusica: "Buscar m\xFAsica",
    maisBuscadas: "Mais buscadas",
    trocarInstrumento: "Trocar de instrumento. Agora: {nome}",
    emAltaTitulo: "Em alta",
    maisVistas: "Mais vistas",
    maisCurtidas: "Mais curtidas"
  },
  gerar: {
    nenhumaDestas: "N\xE3o \xE9 nenhuma destas? Gerar a cifra de um v\xEDdeo",
    atalho: "Gerar cifra",
    atalhoCurto: "Gerar",
    chamada: "Gerar cifra de um v\xEDdeo",
    chamadaNota: "N\xE3o achou? Busque no YouTube (beta)",
    janelaDica: "N\xE3o achou a m\xFAsica no acervo? Busque a grava\xE7\xE3o no YouTube e gere a cifra (beta).",
    foraDoAcervo: 'Gerar a cifra de "{termo}" a partir de um v\xEDdeo',
    outraGravacao: "Quer a cifra de outra grava\xE7\xE3o? Gerar de um v\xEDdeo do YouTube",
    popupProntaSimples: "Pronta! A cifra j\xE1 pode ser vista.",
    acompanhar: "Acompanhar",
    popupTitulo: "Seu pedido de cifra",
    popupFechar: "Fechar",
    popupPronta: "Pronta! A cifra entrou no acervo como vers\xE3o (Autom\xE1tico), sincronizada com o v\xEDdeo.",
    popupEtapa: "Gerando: {etapa} ({n} de {total})",
    popupComecando: "Come\xE7ando\u2026",
    popupPodeFechar: 'Pode fechar esta janela: o pedido continua e aparece em "Prontas".',
    popupVer: "Ver a cifra",
    popupDepois: "Depois",
    progressoTitulo: "Progresso da gera\xE7\xE3o (editores)",
    progressoRestrito: "Esta tela mostra os bastidores da gera\xE7\xE3o e \xE9 s\xF3 para editores.",
    progressoSessao: "Sua sess\xE3o de editor expirou. Entre de novo.",
    progressoEntrar: "Entrar como editor",
    progressoGerando: "gerando",
    progressoNaFila: "na fila",
    progressoProntas24h: "prontas em 24 h",
    progressoEmEspera: "em espera ap\xF3s falha",
    progressoSemConexao: "sem conex\xE3o com a API, tentando de novo",
    progressoNada: "Nenhuma m\xFAsica sendo gerada agora.",
    progressoWorker: "worker {worker}",
    progressoHa: "h\xE1 {tempo}",
    progressoTentativa: "{n}\xAA tentativa",
    progressoEtapas: "Etapas do pipeline",
    progressoSemSinal: "Ainda sem heartbeat.",
    progressoUltimoSinal: "\xDAltimo heartbeat h\xE1 {tempo}.",
    progressoParado: "Sem heartbeat h\xE1 {tempo}: o worker pode ter ca\xEDdo. A reserva expira sozinha e outro worker assume.",
    progressoFalhas: "Falhas recentes",
    progressoTentativas: "{n} tentativa(s)",
    etapaBaixando: "Sincronizando",
    etapaSeparando: "Separar faixas",
    etapaBatida: "Batida",
    etapaAcordes: "Acordes",
    etapaLetra: "Letra",
    etapaMelodia: "Melodia",
    etapaPublicando: "Publicar",
    entrada: "N\xE3o achou a m\xFAsica? Gerar a cifra de um v\xEDdeo do YouTube (beta)",
    titulo: "Gerar cifra de um v\xEDdeo",
    tituloCifra: "{musica} \xB7 {artista} (cifra gerada)",
    descricaoSeo: "Escolha uma grava\xE7\xE3o no YouTube e o Viola Libre tenta tirar os acordes, a batida e a letra no tempo do v\xEDdeo.",
    voltarAcervo: "Voltar ao acervo",
    voltar: "\u2039 Voltar",
    avisoForte: "Rascunho feito por m\xE1quina.",
    avisoTexto: "Para m\xFAsicas que ainda n\xE3o est\xE3o no acervo: escolha a grava\xE7\xE3o no YouTube e o Viola Libre tenta tirar os acordes, a batida e a letra no tempo do v\xEDdeo. Acerta mais em harmonias simples; tens\xF5es e invers\xF5es quase nunca aparecem. Confira de ouvido.",
    passo1: "1. Encontre a grava\xE7\xE3o",
    placeholder: "Nome da m\xFAsica, artista ou link do YouTube",
    buscar: "Buscar",
    buscaIndisponivel: "A busca no YouTube est\xE1 indispon\xEDvel agora. Tente mais tarde ou cole o link do v\xEDdeo.",
    devagar: "Muitas buscas seguidas. Espere um minuto.",
    buscaFalhou: "A busca n\xE3o funcionou agora.",
    passo2: "2. Escolha a grava\xE7\xE3o e solicite",
    nada: "Nada encontrado. Tente com o nome do artista.",
    jaGerada: "\u2713 cifra j\xE1 gerada",
    gerandoAgora: "Gerando agora",
    naFila: "Na fila ({posicao}\xAA)",
    falhou: "N\xE3o deu certo da \xFAltima vez",
    abrir: "Abrir a cifra",
    solicitar: "Solicitar",
    solicitarDeNovo: "Solicitar de novo",
    longoDemais: "V\xEDdeo com mais de 20 minutos: n\xE3o d\xE1 para gerar.",
    filaCheia: "A fila est\xE1 cheia agora. Tente mais tarde.",
    pedidoFalhou: "N\xE3o deu para registrar o pedido agora.",
    passo3: "3. Sendo geradas e prontas",
    tempoMedio: "Cada m\xFAsica leva uns 3 minutos, mais a espera na fila. Pode fechar a p\xE1gina: o pedido continua.",
    painelVazio: "Nenhum pedido ainda.",
    grupoGerando: "Gerando agora",
    grupoFila: "Na fila",
    grupoProntas: "Prontas",
    seuPedido: "seu pedido",
    rodape: "O v\xEDdeo toca pelo player do YouTube; o Viola Libre guarda s\xF3 o tempo dos acordes e da letra.",
    carregando: "Carregando\u2026",
    naoPedida: "Esta cifra ainda n\xE3o foi solicitada.",
    indisponivel: "O YouTube n\xE3o liberou este v\xEDdeo.",
    erroGeral: "N\xE3o deu certo gerar esta cifra. Pode ser tentado de novo daqui a alguns dias.",
    esperaFila: "Na fila: {posicao}\xAA, uns {minutos} min. Esta p\xE1gina atualiza sozinha.",
    esperaSemProcessamento: "Pedido guardado na fila ({posicao}\xAA), mas estamos sem processamento no momento. Ele ser\xE1 gerado quando o processamento voltar; pode fechar a p\xE1gina.",
    semProcessamentoForte: "Sem processamento no momento.",
    semProcessamentoTexto: "Os pedidos continuam sendo aceitos e ficam na fila at\xE9 o processamento voltar.",
    avisoCifraForte: "Gerada automaticamente, pode ter erros.",
    avisoCifra: "Acordes apagados s\xE3o os mais duvidosos.",
    letraBanco: "Letra do banco LRCLIB.",
    letraMaquina: "Letra transcrita pela m\xE1quina: pode ter palavras erradas.",
    semLetra: "N\xE3o achamos a letra; s\xF3 os acordes.",
    acordeAgora: "acorde agora",
    tom: "Tom",
    rolarJunto: "Rolar junto",
    instrumental: "instrumental"
  }
};
var TAB_ROTA = {
  desktop: { path: "/" },
  chords: { path: "/chords" },
  train: { path: "/treinos" },
  afinador: { path: "/afinador" },
  ear: { path: "/ouvido" },
  favorites: { path: "/favoritos" },
  // Painel de configuração, não conteúdo: o que ele mostra é a escolha de quem visita,
  // guardada no navegador dela. Para o rastreador a página é uma casca, e indexá-la só
  // gastaria orçamento. Fica fora do sitemap pelo mesmo motivo.
  preferencias: { path: "/preferencias", noindex: true },
  termos: { path: "/termos" },
  privacidade: { path: "/privacidade" },
  agradecimentos: { path: "/agradecimentos" },
  // Rascunho que vive no navegador de quem escreve: não existe no servidor, não tem
  // versão pública e não deve ser indexado. O robots.txt já bloqueia; o noindex cobre
  // o caso de a URL ser descoberta por um link de fora.
  minhascifras: { path: "/minhascifras", noindex: true }
};
function tabSeo(t, tab) {
  return {
    title: t(`seo.${tab}.title`),
    description: t(`seo.${tab}.description`),
    ...TAB_ROTA[tab]
  };
}
__name(tabSeo, "tabSeo");
__name2(tabSeo, "tabSeo");
function cifraSeo(musica, artista, path) {
  return {
    title: `${musica} \u2014 ${artista} (Cifra)`,
    description: `Cifra de ${musica}, de ${artista}, com os acordes desenhados no bra\xE7o da viola caipira, viol\xE3o e cavaquinho. Troque o tom e veja as varia\xE7\xF5es de cada acorde.`,
    path
  };
}
__name(cifraSeo, "cifraSeo");
__name2(cifraSeo, "cifraSeo");
function artistaSeo(artista, path, total = 0) {
  return {
    title: `Cifras de ${artista}`,
    description: `${total ? `${total} cifras` : "Cifras"} de ${artista} para viola caipira, viol\xE3o e cavaquinho, com os acordes no bra\xE7o do instrumento e troca de tom.`,
    path
  };
}
__name(artistaSeo, "artistaSeo");
__name2(artistaSeo, "artistaSeo");
var SITE_NAME = "Viola Libre";
var SITE_URL = "https://violalibre.com.br";
function fullTitle(title2) {
  return title2 === SITE_NAME ? title2 : `${title2} | ${SITE_NAME}`;
}
__name(fullTitle, "fullTitle");
__name2(fullTitle, "fullTitle");
function absoluteUrl(path) {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
__name(absoluteUrl, "absoluteUrl");
__name2(absoluteUrl, "absoluteUrl");
var prettifySlug = /* @__PURE__ */ __name2((slug) => slug.split("-").filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" "), "prettifySlug");
var API_PUBLICA = "https://api.violalibre.com.br";
var NAO_SAO_ARTISTAS = /* @__PURE__ */ new Set(["gerar", "mashup"]);
function dadosDoCaminho(caminho) {
  const [cifras, artista, ...musica] = caminho.split("/").filter(Boolean);
  if (cifras !== "cifras" || !artista || NAO_SAO_ARTISTAS.has(artista)) return null;
  if (musica.length === 0) return `${API_PUBLICA}/api/artistas/${artista}/musicas`;
  if (musica.length === 2 && ["timing", "print", "grafo"].includes(musica[1])) return null;
  return `${API_PUBLICA}/api/cifra/${artista}/${musica.join("/")}`;
}
__name(dadosDoCaminho, "dadosDoCaminho");
__name2(dadosDoCaminho, "dadosDoCaminho");
var ABAS = {
  "/chords": "chords",
  "/treinos": "train",
  "/afinador": "afinador",
  "/ouvido": "ear",
  "/favoritos": "favorites",
  "/preferencias": "preferencias",
  "/termos": "termos",
  "/privacidade": "privacidade",
  "/agradecimentos": "agradecimentos",
  "/minhascifras": "minhascifras"
};
var VISTAS_DA_CIFRA = /* @__PURE__ */ new Set(["timing", "print", "grafo"]);
var SLUG = /^[\p{L}\p{N}][\p{L}\p{N}._~-]*$/u;
function buscar(chave) {
  let no = ptBR;
  for (const parte of chave.split(".")) no = no?.[parte];
  return typeof no === "string" ? no : chave;
}
__name(buscar, "buscar");
__name2(buscar, "buscar");
function seoDoCaminho(pathname) {
  const caminho = pathname.replace(/\/+$/, "") || "/";
  const aba = Object.hasOwn(ABAS, caminho) ? ABAS[caminho] : void 0;
  if (aba) return tabSeo(buscar, aba);
  if (caminho === "/cifras") {
    return { title: ptBR.explorador.seoTitle, description: ptBR.explorador.seoDescription, path: caminho };
  }
  if (caminho === "/cifras/mashup") {
    return { title: ptBR.mashup.seoTitle, description: ptBR.mashup.seoDescription, path: caminho, noindex: true };
  }
  if (caminho === "/cifras/mashup/todos") {
    return { title: ptBR.mashups.seoTitle, description: ptBR.mashups.seoDescription, path: caminho, noindex: true };
  }
  if (caminho === "/cifras/gerar" || caminho.startsWith("/cifras/gerar/")) {
    return {
      title: ptBR.gerar.titulo,
      description: ptBR.gerar.descricaoSeo,
      path: caminho,
      noindex: caminho !== "/cifras/gerar"
    };
  }
  if (!caminho.startsWith("/cifras/")) return null;
  let partes;
  try {
    partes = caminho.slice("/cifras/".length).split("/").map(decodeURIComponent);
  } catch {
    return null;
  }
  if (!partes.every((p) => SLUG.test(p))) return null;
  const [artista, ...resto] = partes;
  const nomeArtista = prettifySlug(artista);
  if (resto.length === 0) return artistaSeo(nomeArtista, caminho);
  const vista = resto.length === 2 && VISTAS_DA_CIFRA.has(resto[1]);
  const musica = prettifySlug(vista ? resto[0] : resto.join("-"));
  return { ...cifraSeo(musica, nomeArtista, caminho), ...vista ? { noindex: true } : {} };
}
__name(seoDoCaminho, "seoDoCaminho");
__name2(seoDoCaminho, "seoDoCaminho");
var NOTE_NAMES_SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
var NOTE_NAMES_FLAT = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
var CHORD_FORMULAS = [
  {
    name: "Maior",
    suffix: "",
    intervals: [0, 4, 7],
    requiredIntervals: [0, 4]
  },
  {
    name: "Menor",
    suffix: "m",
    intervals: [0, 3, 7],
    requiredIntervals: [0, 3]
  },
  {
    name: "Maior com S\xE9tima (Dominante)",
    suffix: "7",
    intervals: [0, 4, 7, 10],
    requiredIntervals: [0, 4, 10]
  },
  {
    name: "Maior com S\xE9tima Maior",
    suffix: "Maj7",
    intervals: [0, 4, 7, 11],
    requiredIntervals: [0, 4, 11]
  },
  {
    name: "Menor com S\xE9tima",
    suffix: "m7",
    intervals: [0, 3, 7, 10],
    requiredIntervals: [0, 3, 10]
  },
  {
    name: "Meio Diminuto (Menor 7 com Quinta Bemol)",
    suffix: "m7(b5)",
    intervals: [0, 3, 6, 10],
    requiredIntervals: [0, 3, 6, 10]
    // Para samba/MPB, todos os 4 graus são fundamentais
  },
  {
    name: "Dominante com Quinta Bemol",
    suffix: "7(b5)",
    intervals: [0, 4, 6, 10],
    requiredIntervals: [0, 4, 6, 10]
    // flat 5 é crítico
  },
  {
    name: "Diminuto",
    suffix: "dim",
    intervals: [0, 3, 6],
    requiredIntervals: [0, 3, 6]
  },
  {
    name: "Diminuto com S\xE9tima",
    suffix: "dim7",
    intervals: [0, 3, 6, 9],
    requiredIntervals: [0, 3, 6, 9]
  },
  {
    name: "Aumentado",
    suffix: "aug",
    intervals: [0, 4, 8],
    requiredIntervals: [0, 4, 8]
  },
  {
    name: "Menor Aumentado",
    suffix: "m(#5)",
    intervals: [0, 3, 8],
    requiredIntervals: [0, 3, 8]
  },
  {
    name: "Suspenso 4",
    suffix: "sus4",
    intervals: [0, 5, 7],
    requiredIntervals: [0, 5]
  },
  {
    name: "Suspenso 2",
    suffix: "sus2",
    intervals: [0, 2, 7],
    requiredIntervals: [0, 2]
  },
  {
    name: "Sexta",
    suffix: "6",
    intervals: [0, 4, 7, 9],
    requiredIntervals: [0, 4, 9]
  },
  {
    name: "Menor com Sexta",
    suffix: "m6",
    intervals: [0, 3, 7, 9],
    requiredIntervals: [0, 3, 9]
  },
  {
    name: "Menor com Sexta Menor",
    suffix: "m6-",
    intervals: [0, 3, 7, 8],
    requiredIntervals: [0, 3, 8]
  },
  {
    name: "Nona",
    suffix: "7(9)",
    intervals: [0, 4, 7, 10, 14],
    requiredIntervals: [0, 4, 10, 14]
    // 5th can be omitted
  },
  {
    name: "Menor com Nona",
    suffix: "m7(9)",
    intervals: [0, 3, 7, 10, 14],
    requiredIntervals: [0, 3, 10, 14]
  },
  {
    name: "S\xE9tima com Nona Bemol",
    suffix: "7(b9)",
    intervals: [0, 4, 7, 10, 13],
    requiredIntervals: [0, 4, 10, 13]
  },
  {
    name: "S\xE9tima com Nona Aumentada",
    suffix: "7(#9)",
    intervals: [0, 4, 7, 10, 15],
    requiredIntervals: [0, 4, 10, 15]
  },
  {
    name: "Nona Adicionada",
    suffix: "add9",
    intervals: [0, 4, 7, 14],
    requiredIntervals: [0, 4, 14]
  },
  {
    name: "Menor com Nona Adicionada",
    suffix: "m(add9)",
    intervals: [0, 3, 7, 14],
    requiredIntervals: [0, 3, 14]
  },
  {
    name: "S\xE9tima Maior e Nona",
    suffix: "Maj7(9)",
    intervals: [0, 4, 7, 11, 14],
    requiredIntervals: [0, 4, 11, 14]
  },
  {
    name: "Menor com S\xE9tima Maior",
    suffix: "m(Maj7)",
    intervals: [0, 3, 7, 11],
    requiredIntervals: [0, 3, 11]
  },
  {
    name: "Menor com S\xE9tima Maior e Nona",
    suffix: "m(Maj7)(9)",
    intervals: [0, 3, 7, 11, 14],
    requiredIntervals: [0, 3, 11, 14]
  },
  {
    name: "Suspenso 4 com S\xE9tima",
    suffix: "7sus4",
    intervals: [0, 5, 7, 10],
    requiredIntervals: [0, 5, 10]
  },
  {
    name: "Aumentado com S\xE9tima",
    suffix: "7(#5)",
    intervals: [0, 4, 8, 10],
    requiredIntervals: [0, 4, 8, 10]
  },
  {
    name: "Menor com S\xE9tima, Quinta Bemol e Nona",
    suffix: "m7(b5)(9)",
    intervals: [0, 3, 6, 10, 14],
    requiredIntervals: [0, 3, 6, 10, 14]
  },
  {
    name: "S\xE9tima com Quinta Bemol e Nona",
    suffix: "7(b5)(9)",
    intervals: [0, 4, 6, 10, 14],
    requiredIntervals: [0, 4, 6, 10, 14]
  },
  {
    name: "Nona com Quarta Aumentada",
    suffix: "9(4+)",
    intervals: [0, 4, 6, 7, 10, 14],
    requiredIntervals: [0, 4, 6, 10, 14]
  },
  {
    name: "S\xE9tima com Quarta Aumentada",
    suffix: "7(4+)",
    intervals: [0, 4, 6, 7, 10],
    requiredIntervals: [0, 4, 6, 10]
  },
  {
    name: "Sexta com Nona",
    suffix: "6(9)",
    intervals: [0, 4, 7, 9, 14],
    requiredIntervals: [0, 4, 9, 14]
  },
  {
    name: "Menor com Sexta e Nona",
    suffix: "m6(9)",
    intervals: [0, 3, 7, 9, 14],
    requiredIntervals: [0, 3, 9, 14]
  },
  {
    name: "Sexta com Nona Bemol",
    suffix: "6(9-)",
    intervals: [0, 4, 7, 9, 13],
    requiredIntervals: [0, 4, 9, 13]
  },
  {
    name: "Menor com S\xE9tima e D\xE9cima Primeira",
    suffix: "m7(11)",
    intervals: [0, 3, 7, 10, 17],
    requiredIntervals: [0, 3, 10, 17]
  },
  {
    name: "S\xE9tima com D\xE9cima Primeira",
    suffix: "7(11)",
    intervals: [0, 4, 7, 10, 17],
    requiredIntervals: [0, 4, 10, 17]
  },
  {
    name: "S\xE9tima Maior com D\xE9cima Primeira Aumentada",
    suffix: "Maj7(#11)",
    intervals: [0, 4, 7, 11, 18],
    requiredIntervals: [0, 4, 11, 18]
  },
  {
    name: "Power Chord (Quinta)",
    suffix: "5",
    intervals: [0, 7],
    requiredIntervals: [0, 7]
  },
  {
    // Terça isolada (díade): tônica + terça maior, SEM a quinta. Dual do power chord
    // (quinta sem terça). Ex.: D3 = D+F#. Fica de fora do voicing a quinta justa, e o
    // match reverso (detectChord) não confunde um Ré completo (com quinta) com D3.
    name: "Ter\xE7a (d\xEDade)",
    suffix: "3",
    intervals: [0, 4],
    requiredIntervals: [0, 4]
  },
  {
    name: "S\xE9tima Maior",
    suffix: "7M",
    intervals: [0, 4, 7, 11],
    requiredIntervals: [0, 4, 11]
  },
  {
    name: "Power Chord com S\xE9tima Maior",
    suffix: "5(7M)",
    intervals: [0, 7, 11],
    requiredIntervals: [0, 7, 11]
  },
  {
    name: "Suspenso 4",
    suffix: "4",
    intervals: [0, 5, 7],
    requiredIntervals: [0, 5]
  },
  {
    name: "Suspenso",
    suffix: "sus",
    intervals: [0, 5, 7],
    requiredIntervals: [0, 5]
  },
  {
    // Notação BR: '9' puro é tríade + nona, SEM sétima — o mesmo que 'add9'. A nona
    // dominante se escreve '7(9)' ou '7/9', que já têm entrada própria.
    // Conferido no corpus: o diagrama de F9 é x-x-3-2-1-3 = F A C G (sem Eb), e cifras
    // usam os dois símbolos lado a lado na mesma música (Corcovado: C9 e C7(9)).
    name: "Nona Adicionada (nota\xE7\xE3o BR)",
    suffix: "9",
    intervals: [0, 4, 7, 14],
    requiredIntervals: [0, 4, 14]
  },
  {
    name: "S\xE9tima Maior com Nona",
    suffix: "7M(9)",
    intervals: [0, 4, 7, 11, 14],
    requiredIntervals: [0, 4, 11, 14]
  },
  {
    name: "S\xE9tima Maior com Nona",
    suffix: "Maj9",
    intervals: [0, 4, 7, 11, 14],
    requiredIntervals: [0, 4, 11, 14]
  },
  {
    name: "Menor com Nona",
    suffix: "m9",
    intervals: [0, 3, 7, 10, 14],
    requiredIntervals: [0, 3, 10, 14]
  },
  {
    name: "D\xE9cima Primeira",
    suffix: "11",
    intervals: [0, 4, 7, 10, 14, 17],
    requiredIntervals: [0, 4, 10, 17]
  },
  {
    name: "Menor com D\xE9cima Primeira",
    suffix: "m11",
    intervals: [0, 3, 7, 10, 14, 17],
    requiredIntervals: [0, 3, 10, 17]
  },
  {
    name: "D\xE9cima Terceira",
    suffix: "13",
    intervals: [0, 4, 7, 10, 14, 21],
    requiredIntervals: [0, 4, 10, 21]
  },
  {
    name: "Menor com D\xE9cima Terceira",
    suffix: "m13",
    intervals: [0, 3, 7, 10, 14, 21],
    requiredIntervals: [0, 3, 10, 21]
  },
  {
    name: "S\xE9tima com Quarta",
    suffix: "7(4)",
    intervals: [0, 5, 7, 10],
    requiredIntervals: [0, 5, 10]
  },
  {
    name: "S\xE9tima com Quarta e Nona",
    suffix: "7(4/9)",
    intervals: [0, 5, 7, 10, 14],
    requiredIntervals: [0, 5, 10, 14]
  },
  {
    name: "Menor com S\xE9tima e Quarta",
    suffix: "m7(4)",
    intervals: [0, 3, 7, 10, 17],
    requiredIntervals: [0, 3, 10, 17]
  },
  {
    name: "S\xE9tima com D\xE9cima Terceira",
    suffix: "7(13)",
    intervals: [0, 4, 7, 10, 21],
    requiredIntervals: [0, 4, 10, 21]
  },
  {
    name: "Nona Adicionada",
    suffix: "(add9)",
    intervals: [0, 4, 7, 14],
    requiredIntervals: [0, 4, 14]
  },
  {
    name: "Menor com Nona Adicionada",
    suffix: "madd9",
    intervals: [0, 3, 7, 14],
    requiredIntervals: [0, 3, 14]
  },
  {
    // Notação BR: '°' (e 'º', 'o') é o acorde de QUATRO notas — a sétima diminuta. Por isso
    // '°7' quase não aparece em cifra brasileira: o 7 já está subentendido no símbolo.
    // Conferido no corpus: o diagrama de Bº é X-2-3-1-3-1 = B D F G# ([0,3,6,9]), e o
    // próprio markup rotula as cordas com as notas, confirmando a leitura.
    // A tríade diminuta pura fica com 'dim' (grafia internacional) — ver SUFFIX_ALIASES.
    name: "Diminuto com S\xE9tima (nota\xE7\xE3o BR)",
    suffix: "\xB0",
    intervals: [0, 3, 6, 9],
    requiredIntervals: [0, 3, 6, 9]
  },
  {
    name: "Diminuto com S\xE9tima",
    suffix: "\xB07",
    intervals: [0, 3, 6, 9],
    requiredIntervals: [0, 3, 6, 9]
  },
  {
    name: "Meio Diminuto (Menor 7 com Quinta Bemol)",
    suffix: "m7(5-)",
    intervals: [0, 3, 6, 10],
    requiredIntervals: [0, 3, 6, 10]
  },
  {
    name: "Dominante com Quinta Bemol",
    suffix: "7(5-)",
    intervals: [0, 4, 6, 10],
    requiredIntervals: [0, 4, 6, 10]
  },
  {
    name: "S\xE9tima com Nona Bemol",
    suffix: "7(9-)",
    intervals: [0, 4, 7, 10, 13],
    requiredIntervals: [0, 4, 10, 13]
  },
  {
    name: "S\xE9tima com Nona Aumentada",
    suffix: "7(9+)",
    intervals: [0, 4, 7, 10, 15],
    requiredIntervals: [0, 4, 10, 15]
  },
  {
    name: "Aumentado com S\xE9tima",
    suffix: "7(5+)",
    intervals: [0, 4, 8, 10],
    requiredIntervals: [0, 4, 8, 10]
  },
  {
    name: "S\xE9tima com Nona (Formato de Barra)",
    suffix: "7/9",
    intervals: [0, 4, 7, 10, 14],
    requiredIntervals: [0, 4, 10, 14]
  },
  {
    name: "Menor com S\xE9tima e Nona (Formato de Barra)",
    suffix: "m7/9",
    intervals: [0, 3, 7, 10, 14],
    requiredIntervals: [0, 3, 10, 14]
  },
  {
    name: "S\xE9tima com Nona Bemol (Formato de Barra)",
    suffix: "7/9-",
    intervals: [0, 4, 7, 10, 13],
    requiredIntervals: [0, 4, 10, 13]
  },
  {
    name: "S\xE9tima com Nona Aumentada (Formato de Barra)",
    suffix: "7/9+",
    intervals: [0, 4, 7, 10, 15],
    requiredIntervals: [0, 4, 10, 15]
  },
  {
    name: "Segunda Adicionada",
    suffix: "2",
    intervals: [0, 4, 7, 14],
    requiredIntervals: [0, 4, 14]
  },
  {
    name: "Menor com Segunda Adicionada",
    suffix: "m2",
    intervals: [0, 3, 7, 14],
    requiredIntervals: [0, 3, 14]
  },
  {
    name: "Segunda Aumentada Adicionada",
    suffix: "2+",
    intervals: [0, 4, 7, 15],
    requiredIntervals: [0, 4, 15]
  },
  {
    name: "Menor com Segunda Aumentada Adicionada",
    suffix: "m2+",
    intervals: [0, 3, 7, 15],
    requiredIntervals: [0, 3, 15]
  },
  {
    name: "S\xE9tima com D\xE9cima Terceira Bemol",
    suffix: "7(13-)",
    intervals: [0, 4, 7, 10, 20],
    requiredIntervals: [0, 4, 10, 20]
  },
  {
    name: "Menor com S\xE9tima e D\xE9cima Primeira Aumentada",
    suffix: "m7(11+)",
    intervals: [0, 3, 7, 10, 18],
    requiredIntervals: [0, 3, 10, 18]
  },
  {
    name: "S\xE9tima com D\xE9cima Primeira Aumentada",
    suffix: "7(11+)",
    intervals: [0, 4, 7, 10, 18],
    requiredIntervals: [0, 4, 10, 18]
  },
  {
    name: "S\xE9tima com Nona e D\xE9cima Primeira",
    suffix: "7(9/11)",
    intervals: [0, 4, 7, 10, 14, 17],
    requiredIntervals: [0, 4, 10, 14, 17]
  }
];
var GRUPOS = [
  { ptBR: ["7M", "Maj7"], intl: ["Maj7", "7M"] },
  // 7M=21  Maj7=0
  { ptBR: ["m7(5-)", "m7(b5)"], intl: ["m7(b5)", "m7(5-)"] },
  // 7 / 3
  { ptBR: ["7(5-)", "7(b5)"], intl: ["7(b5)", "7(5-)"] },
  // convenção
  { ptBR: ["\xB0", "\xB07", "dim7"], intl: ["dim7", "\xB07", "\xB0"] },
  // °=10  dim7=0
  { ptBR: ["4", "sus4", "sus"], intl: ["sus4", "sus", "4"] },
  // 4=2  sus4=0
  { ptBR: ["7(9)", "7/9"], intl: ["7(9)", "7/9"] },
  // 7(9)=13
  { ptBR: ["m7(9)", "m9", "m7/9"], intl: ["m9", "m7(9)", "m7/9"] },
  // m7(9)=13  m9=2
  { ptBR: ["7(9-)", "7(b9)", "7/9-"], intl: ["7(b9)", "7(9-)", "7/9-"] },
  // 10 / 4
  { ptBR: ["7(9+)", "7(#9)", "7/9+"], intl: ["7(#9)", "7(9+)", "7/9+"] },
  // 2 / 0
  { ptBR: ["9", "add9", "(add9)", "2"], intl: ["add9", "(add9)", "9", "2"] },
  // 9=6  2=2  add9=1
  { ptBR: ["m(add9)", "madd9", "m2"], intl: ["m(add9)", "madd9", "m2"] },
  // convenção
  { ptBR: ["7M(9)", "Maj7(9)", "Maj9"], intl: ["Maj9", "Maj7(9)", "7M(9)"] },
  // 7M(9)=7
  { ptBR: ["7(4)", "7sus4"], intl: ["7sus4", "7(4)"] },
  // 7(4)=5  7sus4=0
  { ptBR: ["7(5+)", "7(#5)"], intl: ["7(#5)", "7(5+)"] },
  // empate 2/2
  { ptBR: ["m7(11)", "m7(4)"], intl: ["m7(11)", "m7(4)"] },
  // m7(11)=3
  { ptBR: ["7(9/11)", "11"], intl: ["11", "7(9/11)"] }
  // 7(9/11)=2
];
var RANKS = {
  "pt-BR": /* @__PURE__ */ new Map(),
  intl: /* @__PURE__ */ new Map()
};
for (const g of GRUPOS) {
  g.ptBR.forEach((suf, i) => RANKS["pt-BR"].set(suf, i));
  g.intl.forEach((suf, i) => RANKS.intl.set(suf, i));
}
function noteNameToPitchClass(name) {
  const normalized = name.trim();
  let index = NOTE_NAMES_SHARP.indexOf(normalized);
  if (index !== -1) return index;
  index = NOTE_NAMES_FLAT.indexOf(normalized);
  if (index !== -1) return index;
  const upper = normalized.charAt(0).toUpperCase() + normalized.slice(1);
  index = NOTE_NAMES_SHARP.indexOf(upper);
  if (index !== -1) return index;
  index = NOTE_NAMES_FLAT.indexOf(upper);
  if (index !== -1) return index;
  throw new Error(`Nota inv\xE1lida: ${name}`);
}
__name(noteNameToPitchClass, "noteNameToPitchClass");
__name2(noteNameToPitchClass, "noteNameToPitchClass");
function parseChordString(chordStr) {
  let root = "";
  let suffix = "";
  let bass = "";
  const parts = chordStr.split("/");
  let mainChord = parts[0].trim();
  for (let i = 1; i < parts.length; i++) {
    const part = parts[i].trim();
    if (/^[A-Ga-g][#b]?$/.test(part)) {
      bass = part;
    } else {
      mainChord += "/" + part;
    }
  }
  if (mainChord.length >= 2 && (mainChord[1] === "#" || mainChord[1] === "b")) {
    root = mainChord.slice(0, 2);
    suffix = mainChord.slice(2);
  } else if (mainChord.length >= 1) {
    root = mainChord.slice(0, 1);
    suffix = mainChord.slice(1);
  }
  return { root, suffix, bass };
}
__name(parseChordString, "parseChordString");
__name2(parseChordString, "parseChordString");
function splitChordAnnotation(token) {
  const prefix = token.match(/^[([|]+/)?.[0] ?? "";
  let end = token.length;
  let depth = 0;
  let lastBalancedClose = -1;
  for (let i = prefix.length; i < token.length; i++) {
    const char = token[i];
    if (char === "(") depth++;
    if (char === ")" && depth > 0) {
      depth--;
      lastBalancedClose = i;
    }
  }
  while (end > prefix.length) {
    const char = token[end - 1];
    if (!(char === ")" && end - 1 > lastBalancedClose) && !/[\]|*,.:?~!'"]/.test(char)) break;
    end--;
  }
  if (token[end] === "." && /^N\.?C$/i.test(token.slice(prefix.length, end))) end++;
  return { prefix, core: token.slice(prefix.length, end), suffix: token.slice(end) };
}
__name(splitChordAnnotation, "splitChordAnnotation");
__name2(splitChordAnnotation, "splitChordAnnotation");
function transposeChordString(chordStr, semitones, preferFlats) {
  const { prefix, core, suffix: annotation } = splitChordAnnotation(chordStr.trim());
  const { root, suffix, bass } = parseChordString(core);
  if (!root) return chordStr;
  try {
    const rootPc = noteNameToPitchClass(root);
    const transposedRootPc = (rootPc + semitones + 120) % 12;
    const transposedRoot = preferFlats ? NOTE_NAMES_FLAT[transposedRootPc] : NOTE_NAMES_SHARP[transposedRootPc];
    let transposedBass = "";
    if (bass) {
      const bassPc = noteNameToPitchClass(bass);
      const transposedBassPc = (bassPc + semitones + 120) % 12;
      transposedBass = preferFlats ? NOTE_NAMES_FLAT[transposedBassPc] : NOTE_NAMES_SHARP[transposedBassPc];
    }
    return prefix + transposedRoot + suffix + (transposedBass ? "/" + transposedBass : "") + annotation;
  } catch {
    return chordStr;
  }
}
__name(transposeChordString, "transposeChordString");
__name2(transposeChordString, "transposeChordString");
var SUFFIX_ALIASES = {
  "\xBA": "\xB0",
  // º → °  (masculine ordinal → degree sign, both mean dim)
  "\xBA7": "\xB07",
  // º7 → °7
  // 'dim' NÃO entra aqui de propósito: é a grafia internacional e guarda a TRÍADE diminuta
  // ([0,3,6]), enquanto '°'/'º'/'o' são as brasileiras e valem a sétima diminuta ([0,3,6,9]).
  // Sem essa separação a tríade ficaria sem nome e o detectChord não saberia identificá-la.
  // No corpus real 'dim' aparece em 1 de 50 cifras, contra 15 de '°'/'º' — o custo é mínimo.
  "dim7": "\xB07",
  "o": "\xB0",
  "o7": "\xB07",
  "+": "aug",
  "M7": "Maj7",
  "maj7": "Maj7",
  "\u0394": "Maj7",
  // Δ → Maj7
  "\u03947": "Maj7",
  "\xF8": "m7(b5)",
  // ø → m7(b5) (half-dim)
  "\xF87": "m7(b5)",
  "m+": "m(#5)",
  // m+ → m(#5) (minor augmented)
  "maug": "m(#5)",
  "m#5": "m(#5)",
  "4/7": "7sus4",
  // notação BR: 4ª + 7ª = 7sus4
  "7/4": "7sus4",
  "4(7)": "7sus4",
  "m7M": "m(Maj7)",
  // notação BR: menor com sétima maior
  "mMaj7": "m(Maj7)",
  "m(7M)": "m(Maj7)",
  "6/9": "6(9)",
  // notação de barra p/ sexta com nona
  "m6/9": "m6(9)",
  "69": "6(9)",
  // 6/9 grudado (ex.: Db69)
  "m69": "m6(9)"
};
function normalizeSuffix(input) {
  let s = input.trim();
  s = s.replace(/º/g, "\xB0");
  s = s.replace(/maj/g, "Maj");
  s = s.replace(/7\+(?![\d#b])/g, "Maj7");
  return SUFFIX_ALIASES[s] ?? s;
}
__name(normalizeSuffix, "normalizeSuffix");
__name2(normalizeSuffix, "normalizeSuffix");
function grauParaIntervalo(grau) {
  switch (grau) {
    case 2:
      return 14;
    // 2ª tratada como 9ª (nona)
    case 3:
      return 4;
    // terça maior
    case 4:
      return 5;
    // quarta justa
    case 5:
      return 7;
    // quinta justa
    case 6:
      return 9;
    // sexta maior
    case 7:
      return 10;
    // sétima (dominante)
    case 9:
      return 14;
    // nona
    case 11:
      return 17;
    // décima primeira
    case 13:
      return 21;
    // décima terceira
    default:
      return null;
  }
}
__name(grauParaIntervalo, "grauParaIntervalo");
__name2(grauParaIntervalo, "grauParaIntervalo");
function parseSuffixToFormula(suffixRaw) {
  let s = suffixRaw.trim();
  if (s === "") return null;
  let third = 4;
  let fifth = 7;
  let seventh = null;
  const extra = /* @__PURE__ */ new Set();
  const required = /* @__PURE__ */ new Set([0]);
  let ok = false;
  let alteredBase = false;
  if (s[0] === "m" && !/^maj/i.test(s)) {
    third = 3;
    s = s.slice(1);
    ok = true;
  }
  const eat = /* @__PURE__ */ __name2((re) => {
    const m = re.exec(s);
    if (m && m.index === 0) {
      s = s.slice(m[0].length);
      return true;
    }
    return false;
  }, "eat");
  if (eat(/^(dim7|°7)(?!M)/)) {
    third = 3;
    fifth = 6;
    seventh = 9;
    required.add(3).add(6).add(9);
    alteredBase = true;
    ok = true;
  } else if (eat(/^(dim|°)/)) {
    third = 3;
    fifth = 6;
    required.add(3).add(6);
    alteredBase = true;
    ok = true;
  } else if (eat(/^aug/)) {
    fifth = 8;
    required.add(8);
    alteredBase = true;
    ok = true;
  } else if (eat(/^sus4/)) {
    third = null;
    extra.add(5);
    required.add(5);
    ok = true;
  } else if (eat(/^sus2/)) {
    third = null;
    extra.add(2);
    required.add(2);
    ok = true;
  } else if (eat(/^sus/)) {
    third = null;
    extra.add(5);
    required.add(5);
    ok = true;
  }
  if (eat(/^(Maj7|M7|7M)/)) {
    seventh = 11;
    ok = true;
  } else if (eat(/^7/)) {
    if (seventh === null) seventh = 10;
    ok = true;
  }
  const rest = s.replace(/[()]/g, " ").replace(/[,/]/g, " ").trim();
  const tokens = rest.length ? rest.split(/\s+/) : [];
  let sawDominantExt = false;
  let sawSixth = false;
  let suppressImplied7 = false;
  let maxExt = -1;
  for (const raw of tokens) {
    let tok = raw;
    if (tok === "") continue;
    if (/^sus4?$/i.test(tok)) {
      third = null;
      extra.add(5);
      required.add(5);
      ok = true;
      continue;
    }
    if (/^sus2$/i.test(tok)) {
      third = null;
      extra.add(2);
      required.add(2);
      ok = true;
      continue;
    }
    if (/^(Maj7|M7|7M)$/.test(tok)) {
      seventh = 11;
      ok = true;
      continue;
    }
    const wasAdd = /^add/i.test(tok);
    if (wasAdd) {
      tok = tok.replace(/^add/i, "");
      suppressImplied7 = true;
    }
    const mm = /^([#b+-]?)(\d+)([#b+-]?)$/.exec(tok);
    if (!mm) return null;
    const accCh = mm[1] || mm[3];
    const acc = accCh === "#" || accCh === "+" ? 1 : accCh === "b" || accCh === "-" ? -1 : 0;
    const grau = parseInt(mm[2], 10);
    switch (grau) {
      case 3:
        third = 4 + acc;
        required.add(4 + acc);
        ok = true;
        break;
      case 5:
        if (acc !== 0) {
          fifth = 7 + acc;
          required.add(7 + acc);
        }
        ok = true;
        break;
      case 4:
        if (wasAdd) {
          extra.add(5);
          required.add(5);
        } else if (acc > 0) {
          extra.add(6);
          required.add(6);
        } else if (acc < 0) {
          extra.add(4);
        } else {
          third = null;
          extra.add(5);
          required.add(5);
        }
        ok = true;
        break;
      case 2:
        extra.add(14);
        ok = true;
        break;
      // 2 como nona adicionada
      case 6:
        extra.add(9);
        required.add(9);
        sawSixth = true;
        ok = true;
        break;
      case 7:
        if (seventh === null) seventh = 10;
        ok = true;
        break;
      case 9:
      case 11:
      case 13: {
        const iv = grauParaIntervalo(grau) + acc;
        extra.add(iv);
        if (acc !== 0) required.add(iv);
        if (grau !== 9 || acc !== 0) sawDominantExt = true;
        maxExt = Math.max(maxExt, iv);
        ok = true;
        break;
      }
      default:
        break;
    }
  }
  if (!ok) return null;
  if (seventh === null && sawDominantExt && !sawSixth && !suppressImplied7 && !alteredBase) seventh = 10;
  if (third !== null) required.add(third);
  if (fifth === 6 || fifth === 8) required.add(fifth);
  if (seventh !== null) required.add(seventh);
  if (maxExt > 0) required.add(maxExt);
  const noteSet = /* @__PURE__ */ new Set([0]);
  if (third !== null) noteSet.add(third);
  if (fifth !== null) noteSet.add(fifth);
  if (seventh !== null) noteSet.add(seventh);
  extra.forEach((iv) => noteSet.add(iv));
  const intervals = Array.from(noteSet).sort((a, b) => a - b);
  const requiredIntervals = Array.from(required).sort((a, b) => a - b);
  return {
    name: `Personalizado (${suffixRaw})`,
    suffix: suffixRaw,
    intervals,
    requiredIntervals
  };
}
__name(parseSuffixToFormula, "parseSuffixToFormula");
__name2(parseSuffixToFormula, "parseSuffixToFormula");
function resolveFormula(suffix) {
  const norm = normalizeSuffix(suffix);
  const fromTable = CHORD_FORMULAS.find((f) => f.suffix === norm);
  if (fromTable) return fromTable;
  return parseSuffixToFormula(norm);
}
__name(resolveFormula, "resolveFormula");
__name2(resolveFormula, "resolveFormula");
var ROOT_RE = /^[A-Ga-g][b#]?$/;
function isValidChordToken(token) {
  const { core: t } = splitChordAnnotation(token.trim());
  if (!t) return false;
  if (/^N\.?C\.?$/i.test(t)) return true;
  const { root, suffix, bass } = parseChordString(t);
  if (!root || !ROOT_RE.test(root)) return false;
  if (bass && !ROOT_RE.test(bass)) return false;
  if (suffix === "") return true;
  return resolveFormula(suffix) !== null;
}
__name(isValidChordToken, "isValidChordToken");
__name2(isValidChordToken, "isValidChordToken");
function buildChord(rootName, suffix, bassName) {
  const root = noteNameToPitchClass(rootName);
  const formula = resolveFormula(suffix);
  if (!formula) {
    throw new Error(`F\xF3rmula n\xE3o encontrada para o sufixo: ${suffix}`);
  }
  let notes = formula.intervals.map((interval) => (root + interval) % 12);
  let bass = void 0;
  if (bassName) {
    bass = noteNameToPitchClass(bassName);
    if (!notes.includes(bass)) {
      notes = [...notes, bass];
    }
  }
  return {
    root,
    rootName,
    formula,
    notes,
    bass,
    bassName
  };
}
__name(buildChord, "buildChord");
__name2(buildChord, "buildChord");
var ESCALA_MAIOR = [0, 2, 4, 5, 7, 9, 11];
var RELATIVA_MENOR = 9;
var QUALIDADE_DO_GRAU = ["", "m", "m", "", "", "m", "m(b5)"];
var MODOS = [
  { nome: "j\xF4nio", grau: 0, suffix: "", prior: 1 },
  { nome: "d\xF3rico", grau: 1, suffix: "m", prior: 0.5 },
  { nome: "fr\xEDgio", grau: 2, suffix: "m", prior: 0.22 },
  { nome: "l\xEDdio", grau: 3, suffix: "", prior: 0.28 },
  { nome: "mixol\xEDdio", grau: 4, suffix: "", prior: 0.6 },
  { nome: "e\xF3lio", grau: 5, suffix: "m", prior: 1 },
  { nome: "l\xF3crio", grau: 6, suffix: "m(b5)", prior: 0.02 }
];
var MODOS_COM_DOMINANTE = /* @__PURE__ */ new Set(["j\xF4nio", "e\xF3lio"]);
var PENALIDADE_MODO = 8;
function numeralDoGrau(intervalo, qualidade, temQuartaJusta) {
  const base = {
    0: "I",
    1: "bII",
    2: "II",
    3: "bIII",
    4: "III",
    5: "IV",
    6: temQuartaJusta ? "bV" : "#IV",
    7: "V",
    8: "bVI",
    9: "VI",
    10: "bVII",
    11: "VII"
  };
  const romano = base[intervalo] ?? "?";
  if (qualidade === "") return romano;
  if (qualidade === "m") return romano.toLowerCase();
  return romano.toLowerCase() + "\xB0";
}
__name(numeralDoGrau, "numeralDoGrau");
__name2(numeralDoGrau, "numeralDoGrau");
var COLECOES_COM_BEMOL = /* @__PURE__ */ new Set([5, 10, 3, 8, 1]);
var LIMITE_ESQUELETO = 12;
var cacheEsqueleto = /* @__PURE__ */ new Map();
function esqueletoDe(acorde) {
  const emCache = cacheEsqueleto.get(acorde);
  if (emCache !== void 0) return emCache;
  let resultado = null;
  try {
    const { root, suffix, bass } = parseChordString(acorde);
    if (root) {
      const chord = buildChord(root, suffix);
      const intervalos = chord.formula.intervals.filter((iv) => iv < LIMITE_ESQUELETO);
      const pcs = intervalos.map((iv) => (chord.root + iv) % 12);
      if (bass) {
        try {
          const bpc = noteNameToPitchClass(bass) % 12;
          if (!pcs.includes(bpc)) pcs.push(bpc);
        } catch {
        }
      }
      const temTercaMenor = intervalos.includes(3);
      const temTercaMaior = intervalos.includes(4);
      const temSetimaMenor = pcs.includes((chord.root + 10) % 12);
      resultado = {
        texto: acorde,
        root: chord.root,
        pcs,
        minor: temTercaMenor ? true : temTercaMaior ? false : null,
        // Sem terça (suspenso) conta como dominante; com terça MENOR, nunca — um `m7` é o
        // ii, não o V, e confundir os dois faria metade do cancioneiro virar dominante.
        dominant: !temTercaMenor && temSetimaMenor,
        diminuto: intervalos.includes(3) && intervalos.includes(6) && intervalos.includes(9)
      };
    }
  } catch {
    resultado = null;
  }
  cacheEsqueleto.set(acorde, resultado);
  return resultado;
}
__name(esqueletoDe, "esqueletoDe");
__name2(esqueletoDe, "esqueletoDe");
function chaveDoEsqueleto(e) {
  return `${e.root}:${[...e.pcs].sort((a, b) => a - b).join(",")}`;
}
__name(chaveDoEsqueleto, "chaveDoEsqueleto");
__name2(chaveDoEsqueleto, "chaveDoEsqueleto");
function colecaoDe(tonicaMaior) {
  return new Set(ESCALA_MAIOR.map((iv) => (tonicaMaior + iv) % 12));
}
__name(colecaoDe, "colecaoDe");
__name2(colecaoDe, "colecaoDe");
function ehDiatonico(esq, colecao) {
  return esq.pcs.every((pc) => colecao.has(pc));
}
__name(ehDiatonico, "ehDiatonico");
__name2(ehDiatonico, "ehDiatonico");
function alvosDiatonicos(esqueletos, colecao) {
  const alvos = /* @__PURE__ */ new Set();
  for (const e of esqueletos) if (e && ehDiatonico(e, colecao)) alvos.add(e.root);
  return alvos;
}
__name(alvosDiatonicos, "alvosDiatonicos");
__name2(alvosDiatonicos, "alvosDiatonicos");
function alvosComCadeia(esqueletos, colecao) {
  const alvos = alvosDiatonicos(esqueletos, colecao);
  const dominantes = esqueletos.filter((e) => e !== null && e.dominant);
  for (; ; ) {
    let mudou = false;
    for (const e of dominantes) {
      if (alvos.has(e.root)) continue;
      if (alvoDoDominante(e, alvos)) {
        alvos.add(e.root);
        mudou = true;
      }
    }
    if (!mudou) break;
  }
  return alvos;
}
__name(alvosComCadeia, "alvosComCadeia");
__name2(alvosComCadeia, "alvosComCadeia");
function alvoDoDominante(esq, alvos) {
  if (!esq.dominant) return null;
  const porQuinta = (esq.root + 5) % 12;
  if (alvos.has(porQuinta)) return { pc: porQuinta, sub: false };
  const porSemitom = (esq.root + 11) % 12;
  if (alvos.has(porSemitom)) return { pc: porSemitom, sub: true };
  return null;
}
__name(alvoDoDominante, "alvoDoDominante");
__name2(alvoDoDominante, "alvoDoDominante");
function alvoDoDiminuto(esq, alvos, seguintes) {
  if (!esq.diminuto) return null;
  const sensiveis = [0, 3, 6, 9].map((iv) => (esq.root + iv + 1) % 12).filter((pc) => alvos.has(pc));
  const tocado = sensiveis.find((pc) => seguintes?.has(pc));
  if (tocado !== void 0) return { pc: tocado, notaComum: false };
  if (alvos.has(esq.root) && seguintes?.has(esq.root)) {
    return { pc: esq.root, notaComum: true };
  }
  if (sensiveis.length > 0) return { pc: sensiveis[0], notaComum: false };
  if (alvos.has(esq.root)) return { pc: esq.root, notaComum: true };
  return null;
}
__name(alvoDoDiminuto, "alvoDoDiminuto");
__name2(alvoDoDiminuto, "alvoDoDiminuto");
function sucessoras(esqueletos) {
  const mapa = /* @__PURE__ */ new Map();
  const validos = esqueletos.filter((e) => e !== null);
  for (let i = 0; i < validos.length - 1; i++) {
    const de = validos[i].root;
    const para = validos[i + 1].root;
    if (chaveDoEsqueleto(validos[i]) === chaveDoEsqueleto(validos[i + 1])) continue;
    const set = mapa.get(de);
    if (set) set.add(para);
    else mapa.set(de, /* @__PURE__ */ new Set([para]));
  }
  return mapa;
}
__name(sucessoras, "sucessoras");
__name2(sucessoras, "sucessoras");
function preparacoesDeIIV(esqueletos, alvos) {
  const porRaiz = /* @__PURE__ */ new Map();
  const validos = esqueletos.filter((e) => e !== null);
  for (let i = 0; i < validos.length - 1; i++) {
    const ii = validos[i];
    const v = validos[i + 1];
    if (ii.minor !== true || !v.dominant) continue;
    if ((ii.root + 5) % 12 !== v.root) continue;
    const alvo = alvoDoDominante(v, alvos);
    if (alvo && !porRaiz.has(ii.root)) porRaiz.set(ii.root, alvo.pc);
  }
  return porRaiz;
}
__name(preparacoesDeIIV, "preparacoesDeIIV");
__name2(preparacoesDeIIV, "preparacoesDeIIV");
function ehIV7(esq, tonic) {
  return esq.dominant && esq.root === (tonic + 5) % 12;
}
__name(ehIV7, "ehIV7");
__name2(ehIV7, "ehIV7");
var MIN_TONICIZACAO = 3;
function descreveDistancia(local, casa) {
  let d = (local - casa + 12) % 12;
  if (d > 6) d -= 12;
  if (d === 0) return { intervalo: "mesma" };
  const nomes = ["", "meioTom", "umTom", "tercaMenor", "tercaMaior", "quarta", "tritono"];
  return {
    intervalo: nomes[Math.abs(d)],
    direcao: d > 0 ? "acima" : "abaixo"
  };
}
__name(descreveDistancia, "descreveDistancia");
__name2(descreveDistancia, "descreveDistancia");
function lerTrechoEm(trecho, tonica, minor, casa) {
  const colecao = colecaoDe(minor ? (tonica + 3) % 12 : tonica);
  const alvos = new Set(trecho.map((e) => e.root));
  const fontes = fontesDeEmprestimo(tonica, minor);
  const comBemol = COLECOES_COM_BEMOL.has(
    minor ? (tonica + 3) % 12 : tonica
  );
  const campo = campoHarmonico(tonica, minor ? MODOS[5] : MODOS[0], comBemol);
  const grauPorRaiz = new Map(
    campo.map((g) => [noteNameToPitchClass(g.chord.replace(/m\(b5\)$|m$/, "")), g.grau])
  );
  const nome = nomeDoTom(tonica, minor, comBemol);
  const distancia = descreveDistancia(tonica, casa);
  const saida = /* @__PURE__ */ new Map();
  for (const e of trecho) {
    let como = null;
    if (ehDiatonico(e, colecao)) {
      const grau = grauPorRaiz.get(e.root);
      como = grau ? { id: "grau", grau } : null;
    } else {
      const dominante = alvoDoDominante(e, alvos);
      if (dominante) {
        const grau = grauPorRaiz.get(dominante.pc);
        como = grau ? { id: "vDe", grau } : { id: "dominante" };
      } else if (ehIV7(e, tonica)) {
        como = { id: "iv7" };
      } else if (emprestimoDe(e, fontes)) {
        como = e.root === tonica ? { id: "grau", grau: minor ? "I" : "i" } : { id: "emprestado" };
      }
    }
    if (!como) return null;
    saida.set(chaveDoEsqueleto(e), { id: "tonicizacao", como, tom: nome, distancia });
  }
  return saida;
}
__name(lerTrechoEm, "lerTrechoEm");
__name2(lerTrechoEm, "lerTrechoEm");
function tonicizacoesPassageiras(esqueletos, ehEstranho, casa) {
  const resultado = /* @__PURE__ */ new Map();
  const validos = esqueletos.filter((e) => e !== null);
  let i = 0;
  while (i < validos.length) {
    if (!ehEstranho(chaveDoEsqueleto(validos[i]))) {
      i++;
      continue;
    }
    let fim = i;
    while (fim < validos.length && ehEstranho(chaveDoEsqueleto(validos[fim]))) fim++;
    const trecho = validos.slice(i, fim);
    i = fim;
    const distintos = new Set(trecho.map(chaveDoEsqueleto));
    if (trecho.length < MIN_TONICIZACAO || distintos.size < 2) continue;
    const frequencia = /* @__PURE__ */ new Map();
    for (const e of trecho) frequencia.set(e.root, (frequencia.get(e.root) ?? 0) + 1);
    const raizes = [...frequencia.keys()].sort(
      (a, b) => Number(b === trecho[0].root) - Number(a === trecho[0].root) || frequencia.get(b) - frequencia.get(a)
    );
    for (const tonica of raizes) {
      const leitura = lerTrechoEm(trecho, tonica, false, casa) ?? lerTrechoEm(trecho, tonica, true, casa);
      if (leitura) {
        for (const [chave, detalhe] of leitura) resultado.set(chave, detalhe);
        break;
      }
    }
  }
  return resultado;
}
__name(tonicizacoesPassageiras, "tonicizacoesPassageiras");
__name2(tonicizacoesPassageiras, "tonicizacoesPassageiras");
function papelNaColecao(esq, colecao, alvos, preparacoes) {
  if (ehDiatonico(esq, colecao)) return "diatonico";
  if (alvoDoDominante(esq, alvos)) return "dominante";
  if (alvoDoDiminuto(esq, alvos)) return "dominante";
  if (esq.minor === true && preparacoes?.has(esq.root)) return "preparacao";
  return "estranho";
}
__name(papelNaColecao, "papelNaColecao");
__name2(papelNaColecao, "papelNaColecao");
function fontesDeEmprestimo(tonic, minor) {
  const paralela = colecaoDe(minor ? tonic : (tonic + 3) % 12);
  const dorica = colecaoDe((tonic + 10) % 12);
  return [
    { fonte: minor ? "paraleloMaior" : "paraleloMenor", colecao: paralela },
    { fonte: "menorSextaMaior", colecao: dorica }
  ];
}
__name(fontesDeEmprestimo, "fontesDeEmprestimo");
__name2(fontesDeEmprestimo, "fontesDeEmprestimo");
function grauDeRaiz(grau) {
  return grau ? { id: "grau", grau } : void 0;
}
__name(grauDeRaiz, "grauDeRaiz");
__name2(grauDeRaiz, "grauDeRaiz");
function emprestimoDe(esq, fontes) {
  for (const f of fontes) if (ehDiatonico(esq, f.colecao)) return f.fonte;
  return null;
}
__name(emprestimoDe, "emprestimoDe");
__name2(emprestimoDe, "emprestimoDe");
function pesoPosicional(indice, total) {
  if (indice < 8) return 1.6;
  if (indice >= total - 4) return 1.6;
  return 1;
}
__name(pesoPosicional, "pesoPosicional");
__name2(pesoPosicional, "pesoPosicional");
function pontuarColecoes(esqueletos) {
  const total = esqueletos.length;
  const notas = new Array(12).fill(0);
  for (let tonicaMaior = 0; tonicaMaior < 12; tonicaMaior++) {
    const colecao = colecaoDe(tonicaMaior);
    let soma = 0;
    for (let i = 0; i < total; i++) {
      const esq = esqueletos[i];
      if (!esq) continue;
      let dentro = 0;
      for (const pc of esq.pcs) if (colecao.has(pc)) dentro++;
      const fora = esq.pcs.length - dentro;
      soma += pesoPosicional(i, total) * ((dentro - fora) / esq.pcs.length);
    }
    notas[tonicaMaior] = soma;
  }
  return notas;
}
__name(pontuarColecoes, "pontuarColecoes");
__name2(pontuarColecoes, "pontuarColecoes");
function pontuarTonica(esqueletos, tonic, minor, modo) {
  const validos = esqueletos.filter((e) => e !== null);
  if (validos.length === 0) return { total: 0, sinais: [] };
  const sinais = [];
  let score = 0;
  const anota = /* @__PURE__ */ __name2((sinal, pontos) => {
    if (pontos !== 0) sinais.push({ ...sinal, pontos });
  }, "anota");
  const ehTonica = /* @__PURE__ */ __name2((e) => e.root === tonic && (e.minor === minor || e.minor === null), "ehTonica");
  const dominanteDaTonica = (tonic + 7) % 12;
  for (let i = 1; i < validos.length; i++) {
    const ant = validos[i - 1];
    const cur = validos[i];
    if (ant.root === dominanteDaTonica && ant.dominant && ehTonica(cur)) {
      score += 6;
      anota({ id: "cadencia", acordes: [ant.texto, cur.texto] }, 6);
      break;
    }
  }
  const ultimo = validos[validos.length - 1];
  if (ultimo.root === tonic) {
    const p = ehTonica(ultimo) ? 10 : 4;
    score += p;
    anota({ id: "terminaEm", acordes: [ultimo.texto] }, p);
  }
  const dominanteIdiomatico = !modo || MODOS_COM_DOMINANTE.has(modo.nome);
  const oDominante = validos.find((e) => e.root === dominanteDaTonica && e.dominant);
  if (dominanteIdiomatico && oDominante) {
    const p = minor ? 5 : 3;
    score += p;
    anota({ id: "dominanteAparece", acordes: [oDominante.texto] }, p);
  }
  const primeiro = validos[0];
  if (primeiro.root === tonic) {
    const p = ehTonica(primeiro) ? 5 : 2;
    score += p;
    anota({ id: "comecaEm", acordes: [primeiro.texto] }, p);
  }
  const ocorrencias = validos.filter(ehTonica).length;
  const pFreq = Math.min(4, ocorrencias / validos.length * 12);
  score += pFreq;
  anota(
    { id: "tonicaAparece", vezes: ocorrencias, total: validos.length },
    Math.round(pFreq * 10) / 10
  );
  return { total: score, sinais };
}
__name(pontuarTonica, "pontuarTonica");
__name2(pontuarTonica, "pontuarTonica");
function campoHarmonico(tonic, modo, comBemol, usadosPorGrau) {
  const tabela = comBemol ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP;
  const raizDoModo = ESCALA_MAIOR[modo.grau];
  const intervalos = ESCALA_MAIOR.map((_, i) => {
    const idx = (modo.grau + i) % 7;
    return (ESCALA_MAIOR[idx] - raizDoModo + 12) % 12;
  });
  const temQuartaJusta = intervalos.includes(5);
  return intervalos.map((iv, i) => {
    const idx = (modo.grau + i) % 7;
    const qualidade = QUALIDADE_DO_GRAU[idx];
    const pc = (tonic + iv) % 12;
    return {
      grau: numeralDoGrau(iv, qualidade, temQuartaJusta),
      chord: tabela[pc] + qualidade,
      usado: usadosPorGrau ? usadosPorGrau.has(pc) : false
    };
  });
}
__name(campoHarmonico, "campoHarmonico");
__name2(campoHarmonico, "campoHarmonico");
function nomeDoTom(tonic, minor, comBemol) {
  const tabela = comBemol ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP;
  return tabela[tonic] + (minor ? "m" : "");
}
__name(nomeDoTom, "nomeDoTom");
__name2(nomeDoTom, "nomeDoTom");
function esqueletosDe(chords) {
  return chords.map(esqueletoDe);
}
__name(esqueletosDe, "esqueletosDe");
__name2(esqueletosDe, "esqueletosDe");
function detectKey(chords) {
  const esqueletos = esqueletosDe(chords);
  const validos = esqueletos.filter((e) => e !== null).length;
  if (validos === 0) return null;
  const notasColecao = pontuarColecoes(esqueletos);
  const maxColecao = Math.max(...notasColecao);
  const candidates = [];
  const distintos = /* @__PURE__ */ new Map();
  const variantes = /* @__PURE__ */ new Map();
  for (const e of esqueletos) {
    if (!e) continue;
    const chave = chaveDoEsqueleto(e);
    if (!distintos.has(chave)) distintos.set(chave, e);
    const lista = variantes.get(chave);
    if (lista) {
      if (!lista.includes(e.texto)) lista.push(e.texto);
    } else {
      variantes.set(chave, [e.texto]);
    }
  }
  for (let tonicaMaior = 0; tonicaMaior < 12; tonicaMaior++) {
    const encaixe = maxColecao > 0 ? notasColecao[tonicaMaior] / maxColecao : 0;
    const comBemol = COLECOES_COM_BEMOL.has(tonicaMaior);
    const colecao = colecaoDe(tonicaMaior);
    const alvos = alvosComCadeia(esqueletos, colecao);
    const preparacoes = preparacoesDeIIV(esqueletos, alvos);
    const usados = /* @__PURE__ */ new Set();
    let cabem = 0;
    let dominantes = 0;
    let preparacoesContadas = 0;
    const estranhos = [];
    for (const esq of distintos.values()) {
      const papel = papelNaColecao(esq, colecao, alvos, preparacoes);
      if (papel === "diatonico") {
        usados.add(esq.root);
        cabem++;
      } else if (papel === "dominante") {
        cabem++;
        dominantes++;
      } else if (papel === "preparacao") {
        cabem++;
        preparacoesContadas++;
      } else {
        estranhos.push(esq);
      }
    }
    for (const modo of MODOS) {
      const tonic = (tonicaMaior + ESCALA_MAIOR[modo.grau]) % 12;
      const minor = modo.suffix.startsWith("m");
      const repouso = pontuarTonica(esqueletos, tonic, minor, modo);
      const fontes = fontesDeEmprestimo(tonic, minor);
      const emprestados = estranhos.filter(
        (e) => emprestimoDe(e, fontes) !== null || ehIV7(e, tonic)
      ).length;
      const tabela = comBemol ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP;
      const key = tabela[tonic] + (minor ? "m" : "");
      const penalidadeModo = (modo.prior - 1) * PENALIDADE_MODO;
      const ehComum = modo.nome === "j\xF4nio" || modo.nome === "e\xF3lio";
      candidates.push({
        key,
        nome: ehComum ? key : `${tabela[tonic]} ${modo.nome}`,
        modo,
        tonic,
        minor,
        score: encaixe * 20 + repouso.total + penalidadeModo,
        analise: {
          encaixe: Math.round(encaixe * 200) / 10,
          repouso: Math.round(repouso.total * 10) / 10,
          penalidadeModo: Math.round(penalidadeModo * 10) / 10,
          sinais: repouso.sinais,
          acordes: []
          // preenchido só para os que vão à tela (ver abaixo)
        },
        fits: cabem + emprestados,
        dominantes,
        preparacoes: preparacoesContadas,
        emprestados,
        total: distintos.size,
        campo: campoHarmonico(tonic, modo, comBemol, usados)
      });
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  const melhor = candidates[0];
  const segundo = candidates[1];
  const rivalDeOutroTom = candidates.find((c) => c.key !== melhor.key) ?? segundo;
  const margem = melhor.score > 0 ? (melhor.score - rivalDeOutroTom.score) / melhor.score : 0;
  const porColecao = detectarRegioes(esqueletos, chords.length);
  const porModo = porColecao.regions.length > 0 ? [] : regioesPorModo(esqueletos, melhor.tonic, chords.length);
  const regions = porColecao.regions.length > 0 ? porColecao.regions : porModo;
  const instavel = porColecao.instavel || porModo.length > 0;
  const modulates = instavel;
  for (const r of regions) {
    const bruto = ((r.tonic - melhor.tonic) % 12 + 12) % 12;
    r.semitons = bruto > 6 ? bruto - 12 : bruto;
  }
  const cobertura = /* @__PURE__ */ __name2((c) => c.fits - c.emprestados, "cobertura");
  const melhorCobertura = Math.max(...candidates.map(cobertura));
  const rivalCobreMais = melhorCobertura - cobertura(melhor);
  let confidence;
  if (modulates) confidence = "baixa";
  else if (margem >= 0.25) confidence = "alta";
  else if (margem >= 0.1) confidence = "media";
  else confidence = "baixa";
  if (confidence === "alta" && rivalCobreMais >= 2) confidence = "media";
  const noPareo = (melhor.score > 0 ? candidates.filter((c) => c.score >= melhor.score * 0.75) : candidates).filter((c) => c === melhor || c.fits > 0);
  const maisCoberto = candidates.find((c) => cobertura(c) === melhorCobertura);
  const pool = new Set(noPareo);
  if (rivalCobreMais >= 2 && maisCoberto) pool.add(maisCoberto);
  const alternativas = [...pool].filter((c) => c !== melhor).sort((a, b) => b.fits - a.fits || b.score - a.score);
  const limite = confidence === "alta" ? 0 : 3;
  const escolhidos = [melhor, ...alternativas.slice(0, limite)];
  for (const c of escolhidos) {
    if (!c.analise) continue;
    const colecao = colecaoDe((c.tonic - ESCALA_MAIOR[c.modo.grau] + 24) % 12);
    const alvos = alvosComCadeia(esqueletos, colecao);
    const preparacoes = preparacoesDeIIV(esqueletos, alvos);
    const seguintes = sucessoras(esqueletos);
    const fontes = fontesDeEmprestimo(c.tonic, c.minor);
    const grauPorRaiz = new Map(
      c.campo.map((g) => [noteNameToPitchClass(g.chord.replace(/m\(b5\)$|m$/, "")), g.grau])
    );
    const reconhecidos = [...distintos.values()];
    const textoPorRaiz = /* @__PURE__ */ new Map();
    for (const e of reconhecidos) if (!textoPorRaiz.has(e.root)) textoPorRaiz.set(e.root, e.texto);
    c.analise.acordes = reconhecidos.map((esq) => {
      const grafias = variantes.get(chaveDoEsqueleto(esq)) ?? [esq.texto];
      const papel = papelNaColecao(esq, colecao, alvos, preparacoes);
      if (papel === "diatonico") {
        return {
          chord: esq.texto,
          variantes: grafias,
          papel: "campo",
          detalhe: grauDeRaiz(grauPorRaiz.get(esq.root))
        };
      }
      if (papel === "dominante") {
        const porQuinta = alvoDoDominante(esq, alvos);
        if (porQuinta) {
          const grau2 = grauPorRaiz.get(porQuinta.pc);
          const alvo = grau2 ?? textoPorRaiz.get(porQuinta.pc);
          return {
            chord: esq.texto,
            variantes: grafias,
            papel: "dominante",
            detalhe: porQuinta.sub ? alvo ? { id: "subV", alvo } : { id: "dominanteSeguinte" } : grau2 ? { id: "toniciza", grau: grau2 } : alvo ? { id: "dominanteDoDominante", alvo } : { id: "dominanteSeguinte" }
          };
        }
        const dim = alvoDoDiminuto(esq, alvos, seguintes.get(esq.root));
        const grau = grauPorRaiz.get(dim.pc) ?? "";
        return {
          chord: esq.texto,
          variantes: grafias,
          papel: "dominante",
          detalhe: dim.notaComum ? { id: "dimNotaComum", grau } : { id: "dimMeioTom", grau }
        };
      }
      if (papel === "preparacao") {
        const alvo = preparacoes.get(esq.root);
        return {
          chord: esq.texto,
          variantes: grafias,
          papel: "preparacao",
          detalhe: { id: "iiDeIIV", grau: grauPorRaiz.get(alvo) ?? "" }
        };
      }
      if (ehIV7(esq, c.tonic)) {
        return {
          chord: esq.texto,
          variantes: grafias,
          papel: "emprestado",
          detalhe: { id: "iv7Blues" }
        };
      }
      const emprestimo = emprestimoDe(esq, fontes);
      if (emprestimo) {
        return {
          chord: esq.texto,
          variantes: grafias,
          papel: "emprestado",
          detalhe: { id: "emprestimo", fonte: emprestimo }
        };
      }
      return { chord: esq.texto, variantes: grafias, papel: "estranho" };
    });
    const semExplicacao = new Set(
      reconhecidos.filter((_, i) => c.analise.acordes[i].papel === "estranho").map(chaveDoEsqueleto)
    );
    if (semExplicacao.size > 0) {
      const local = tonicizacoesPassageiras(
        esqueletos,
        (chave) => semExplicacao.has(chave),
        c.tonic
      );
      for (let i = 0; i < reconhecidos.length; i++) {
        const detalhe = local.get(chaveDoEsqueleto(reconhecidos[i]));
        if (detalhe) {
          c.analise.acordes[i] = {
            ...c.analise.acordes[i],
            papel: "tonicizacao",
            detalhe
          };
        }
      }
    }
  }
  return {
    key: melhor.key,
    tonic: melhor.tonic,
    minor: melhor.minor,
    confidence,
    nome: melhor.nome,
    modo: melhor.modo,
    margin: Math.max(0, Math.min(1, margem)),
    preferFlats: COLECOES_COM_BEMOL.has(
      melhor.minor ? (melhor.tonic + 3) % 12 : melhor.tonic
    ),
    candidates: escolhidos,
    modulates,
    regions: modulates ? regions : []
  };
}
__name(detectKey, "detectKey");
__name2(detectKey, "detectKey");
var JANELA = 12;
var PASSO = 4;
var FOLGA = 1.15;
var MIN_JANELAS = 2;
function agrupar(janelas) {
  const grupos = [];
  for (const j of janelas) {
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.colecao === j.colecao) {
      ultimo.fim = j.fim;
      ultimo.n++;
    } else {
      grupos.push({ inicio: j.inicio, fim: j.fim, colecao: j.colecao, n: 1 });
    }
  }
  return grupos;
}
__name(agrupar, "agrupar");
__name2(agrupar, "agrupar");
var MAX_REGIOES = 4;
var MIN_OCORRENCIAS_DO_MODO = 2;
var MIN_TRECHO_DE_MODO = 8;
function regioesPorModo(esqueletos, tonic, total) {
  const marcas = [];
  for (let i = 0; i < esqueletos.length; i++) {
    const e = esqueletos[i];
    if (e && e.root === tonic && e.minor !== null && !e.dominant) {
      marcas.push({ i, minor: e.minor });
    }
  }
  if (marcas.length === 0) return [];
  const corridas = [];
  for (const m of marcas) {
    const ultima = corridas[corridas.length - 1];
    if (ultima && ultima.minor === m.minor) ultima.n++;
    else corridas.push({ inicio: m.i, minor: m.minor, n: 1 });
  }
  const firmes = corridas.filter((c) => c.n >= MIN_OCORRENCIAS_DO_MODO);
  if (firmes.length < 2) return [];
  if (!firmes.some((c) => c.minor) || !firmes.some((c) => !c.minor)) return [];
  const regioes = firmes.map((c, k) => {
    const comBemol = COLECOES_COM_BEMOL.has(
      c.minor ? (tonic + 3) % 12 : tonic
    );
    return {
      from: k === 0 ? 0 : c.inicio,
      to: k === firmes.length - 1 ? total - 1 : firmes[k + 1].inicio - 1,
      key: nomeDoTom(tonic, c.minor, comBemol),
      tonic,
      semitons: 0
    };
  });
  if (regioes.some((r) => r.to - r.from + 1 < MIN_TRECHO_DE_MODO)) return [];
  return regioes;
}
__name(regioesPorModo, "regioesPorModo");
__name2(regioesPorModo, "regioesPorModo");
function detectarRegioes(esqueletos, total) {
  if (total < JANELA * 2) return { instavel: false, regions: [] };
  const globais = pontuarColecoes(esqueletos);
  const colecaoGlobal = globais.indexOf(Math.max(...globais));
  const janelas = [];
  for (let i = 0; i + JANELA <= total; i += PASSO) {
    const trecho = esqueletos.slice(i, i + JANELA);
    const notas = pontuarColecoes(trecho);
    const melhor = notas.indexOf(Math.max(...notas));
    const colecao = melhor !== colecaoGlobal && notas[melhor] > notas[colecaoGlobal] * FOLGA ? melhor : colecaoGlobal;
    janelas.push({ inicio: i, fim: i + JANELA - 1, colecao });
  }
  for (let i = 1; i < janelas.length - 1; i++) {
    const ant = janelas[i - 1].colecao;
    if (ant === janelas[i + 1].colecao && janelas[i].colecao !== ant) {
      janelas[i].colecao = ant;
    }
  }
  let grupos = agrupar(janelas);
  for (let i = 1; i < grupos.length; i++) {
    if (grupos[i].n < MIN_JANELAS) grupos[i].colecao = grupos[i - 1].colecao;
  }
  grupos = agrupar(
    grupos.map((g) => ({ inicio: g.inicio, fim: g.fim, colecao: g.colecao }))
  );
  if (grupos.length > 1 && grupos[0].fim - grupos[0].inicio + 1 < JANELA + PASSO) {
    grupos[1].inicio = grupos[0].inicio;
    grupos.shift();
  }
  if (grupos.length < 2) return { instavel: false, regions: [] };
  if (grupos.length > MAX_REGIOES) return { instavel: true, regions: [] };
  const regions = grupos.map((g) => {
    const trecho = esqueletos.slice(g.inicio, g.fim + 1);
    const comBemol = COLECOES_COM_BEMOL.has(g.colecao);
    const relativaMenor = (g.colecao + RELATIVA_MENOR) % 12;
    const maior = pontuarTonica(trecho, g.colecao, false).total;
    const menor = pontuarTonica(trecho, relativaMenor, true).total;
    const minor = menor > maior;
    const tonicaDoTrecho = minor ? relativaMenor : g.colecao;
    return {
      from: g.inicio,
      to: Math.min(g.fim, total - 1),
      key: nomeDoTom(tonicaDoTrecho, minor, comBemol),
      tonic: tonicaDoTrecho,
      // Preenchido em detectKey, que é quem conhece a tônica de casa.
      semitons: 0
    };
  });
  return { instavel: true, regions };
}
__name(detectarRegioes, "detectarRegioes");
__name2(detectarRegioes, "detectarRegioes");
var CHORD_TOKEN_RE = /[^\s|]+/g;
function splitGluedChords(text, col) {
  if (isValidChordToken(text)) return [{ text, col }];
  const cuts = [...text.matchAll(/\)(?=[A-G])/g)].map((m) => m.index + 1);
  if (cuts.length === 0) return [{ text, col }];
  const parts = [];
  let start = 0;
  for (const end of [...cuts, text.length]) {
    parts.push({ text: text.slice(start, end), col: col + start });
    start = end;
  }
  return parts.every((part) => isValidChordToken(part.text)) ? parts : [{ text, col }];
}
__name(splitGluedChords, "splitGluedChords");
__name2(splitGluedChords, "splitGluedChords");
function chordLineTokens(line) {
  return [...line.matchAll(CHORD_TOKEN_RE)].flatMap((match2) => splitGluedChords(match2[0], match2.index));
}
__name(chordLineTokens, "chordLineTokens");
__name2(chordLineTokens, "chordLineTokens");
function isChordLine(line) {
  const tokens = chordLineTokens(line).filter((token) => !/^[()]+$/.test(token.text));
  const marker = tokens[0] && /^\[[^\]]+\]$/.test(tokens[0].text) && !isValidChordToken(tokens[0].text);
  const chords = marker ? tokens.slice(1) : tokens;
  return chords.length > 0 && chords.every((token) => isValidChordToken(token.text));
}
__name(isChordLine, "isChordLine");
__name2(isChordLine, "isChordLine");
function parseChordLine(line) {
  const result = [];
  for (const token of chordLineTokens(line)) {
    if (!isValidChordToken(token.text)) continue;
    const { prefix, core } = splitChordAnnotation(token.text);
    result.push({ text: core, col: token.col + prefix.length });
  }
  return result;
}
__name(parseChordLine, "parseChordLine");
__name2(parseChordLine, "parseChordLine");
function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
__name(escapeHtml, "escapeHtml");
__name2(escapeHtml, "escapeHtml");
function renderChordLine(line, semitones) {
  let html = "";
  let end = 0;
  for (const { text, col } of parseChordLine(line)) {
    const chord = semitones === 0 ? text : transposeChordString(text, semitones, false);
    html += escapeHtml(line.slice(end, col)) + "<b>" + escapeHtml(chord) + "</b>";
    end = col + text.length;
  }
  return html + escapeHtml(line.slice(end));
}
__name(renderChordLine, "renderChordLine");
__name2(renderChordLine, "renderChordLine");
function formatCifraChordHtml(html, semitones = 0) {
  const decodeAnnotations = /* @__PURE__ */ __name2((text) => text.replace(/&nbsp;/g, "\xA0").replace(/&quot;|&#34;|&#x22;/gi, '"').replace(/&apos;|&#39;|&#x27;/gi, "'"), "decodeAnnotations");
  return html.split(/(\n|<br\s*\/?>|<\/?pre\b[^>]*>)/gi).map((line) => {
    const plain = decodeAnnotations(line.replace(/<\/?b>/gi, ""));
    if (isChordLine(plain)) return renderChordLine(plain, semitones);
    return line.replace(/<b>(.*?)<\/b>/gi, (tag, body) => {
      const text = decodeAnnotations(body);
      if (isChordLine(text)) return renderChordLine(text, semitones);
      return semitones === 0 ? tag : "<b>" + transposeChordString(body, semitones, false) + "</b>";
    });
  }).join("");
}
__name(formatCifraChordHtml, "formatCifraChordHtml");
__name2(formatCifraChordHtml, "formatCifraChordHtml");
function acordesDaCifra(html) {
  const marcado = formatCifraChordHtml(html);
  const regex = /<b>(.*?)<\/b>/g;
  const todos = [];
  let match2;
  while ((match2 = regex.exec(marcado)) !== null) {
    const raw = match2[1].replace(/&nbsp;/g, " ").replace(/<[^>]*>/g, " ").trim();
    if (!raw) continue;
    for (const acorde of raw.split(/\s+/)) {
      if (acorde) todos.push(acorde);
    }
  }
  return todos;
}
__name(acordesDaCifra, "acordesDaCifra");
__name2(acordesDaCifra, "acordesDaCifra");
function acordesDistintos(todos) {
  const vistos = [];
  for (const acorde of todos) {
    if (!vistos.includes(acorde)) vistos.push(acorde);
  }
  return vistos;
}
__name(acordesDistintos, "acordesDistintos");
__name2(acordesDistintos, "acordesDistintos");
var MAXIMO_DE_MUSICAS = 200;
var MAXIMO_DE_ACORDES_PARA_O_TOM = 200;
var escapar = /* @__PURE__ */ __name2((texto2) => texto2.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), "escapar");
var texto = /* @__PURE__ */ __name2((valor) => typeof valor === "string" && valor.trim() ? valor.trim() : null, "texto");
var link = /* @__PURE__ */ __name2((caminho, rotulo) => `<a href="${escapar(absoluteUrl(caminho))}">${escapar(rotulo)}</a>`, "link");
var moldura = /* @__PURE__ */ __name2((miolo) => `<main style="max-width:44rem;margin:1rem auto;padding:1rem;background:#fffdf7;color:#1f1a17;font:16px/1.6 system-ui,sans-serif">${miolo}</main>`, "moldura");
function conteudoDaCifra(caminho, dados) {
  if (typeof dados !== "object" || dados === null) return null;
  const { title: title2, artist_name, artist_genre, content_html, version_name } = dados;
  const musica = texto(title2);
  if (!musica) return null;
  const slugDoArtista = caminho.split("/")[2];
  const artista = texto(artist_name) ?? prettifySlug(slugDoArtista);
  const todos = acordesDaCifra(typeof content_html === "string" ? content_html : "");
  const acordes = acordesDistintos(todos);
  const tom = todos.length <= MAXIMO_DE_ACORDES_PARA_O_TOM ? detectKey(todos) : null;
  const genero = texto(artist_genre);
  const versao = texto(version_name);
  const itens = [
    `<li>Artista: ${link(`/cifras/${slugDoArtista}`, artista)}</li>`,
    genero && `<li>G\xEAnero: ${escapar(genero)}</li>`,
    versao && versao !== "Principal" && `<li>Vers\xE3o: ${escapar(versao)}</li>`,
    // O tom é estimado pelos acordes. Com confiança baixa, calar é melhor que chutar.
    tom && tom.confidence !== "baixa" && `<li>Tom prov\xE1vel: ${escapar(tom.nome)}</li>`,
    acordes.length > 0 && `<li>Acordes: ${escapar(acordes.join(", "))}</li>`
  ].filter(Boolean).join("");
  return {
    seo: cifraSeo(musica, artista, caminho),
    html: moldura(
      `<h1>${escapar(`${musica}, de ${artista}`)}</h1><ul>${itens}</ul><p>A p\xE1gina completa mostra a cifra, os acordes desenhados no bra\xE7o da viola caipira, do viol\xE3o e do cavaquinho, a troca de tom e as afina\xE7\xF5es. Ela precisa de JavaScript.</p><p>${link("/cifras", "Explorar o acervo")}</p>`
    )
  };
}
__name(conteudoDaCifra, "conteudoDaCifra");
__name2(conteudoDaCifra, "conteudoDaCifra");
function conteudoDoArtista(caminho, dados) {
  if (!Array.isArray(dados)) return null;
  const porTitulo = /* @__PURE__ */ new Map();
  for (const item of dados) {
    const titulo = texto(item?.title);
    const slug = texto(item?.slug);
    if (titulo && slug && !porTitulo.has(titulo.toLowerCase())) porTitulo.set(titulo.toLowerCase(), { titulo, slug });
  }
  if (porTitulo.size === 0) return null;
  const artista = prettifySlug(caminho.split("/")[2]);
  const musicas = [...porTitulo.values()];
  const visiveis = musicas.slice(0, MAXIMO_DE_MUSICAS);
  const resto = musicas.length - visiveis.length;
  return {
    seo: artistaSeo(artista, caminho, musicas.length),
    html: moldura(
      `<h1>${escapar(`Cifras de ${artista}`)}</h1><p>${musicas.length} ${musicas.length === 1 ? "m\xFAsica" : "m\xFAsicas"} no acervo.</p><ul>${visiveis.map((m) => `<li>${link(`${caminho}/${m.slug}`, m.titulo)}</li>`).join("")}</ul>` + (resto > 0 ? `<p>E mais ${resto}. A lista inteira est\xE1 nos <a href="${escapar(dadosDoCaminho(caminho))}">dados em JSON</a>.</p>` : "") + `<p>${link("/cifras", "Explorar o acervo")}</p>`
    )
  };
}
__name(conteudoDoArtista, "conteudoDoArtista");
__name2(conteudoDoArtista, "conteudoDoArtista");
var SEM_RESPOSTA = { tipo: "semResposta" };
var LIMITE_MS = 800;
var PAUSA_MS = 3e4;
var GUARDAR_S = 86400;
var GUARDAR_INEXISTENTE_S = 600;
var VERSAO = "v1";
var pausadoAte = 0;
var borda = /* @__PURE__ */ __name2(() => typeof caches === "undefined" ? null : caches.default ?? null, "borda");
async function perguntar(caminho, endereco, chave) {
  const resposta = await fetch(endereco, {
    headers: { "X-Viola-Site": chave, "User-Agent": "viola-libre-pages/1", Accept: "application/json" },
    signal: AbortSignal.timeout(LIMITE_MS)
  });
  if (resposta.status === 404) return { tipo: "inexistente" };
  if (!resposta.ok) throw new Error(`API respondeu ${resposta.status}`);
  const dados = await resposta.json();
  const ehArtista = caminho.split("/").length === 3;
  if (ehArtista && Array.isArray(dados) && dados.length === 0) return { tipo: "inexistente" };
  const conteudo = ehArtista ? conteudoDoArtista(caminho, dados) : conteudoDaCifra(caminho, dados);
  return conteudo ? { tipo: "achou", conteudo } : SEM_RESPOSTA;
}
__name(perguntar, "perguntar");
__name2(perguntar, "perguntar");
async function consultar(caminho, chave, depois) {
  const endereco = dadosDoCaminho(caminho);
  if (!chave || !endereco) return SEM_RESPOSTA;
  try {
    const cache = borda();
    const guardadoEm = `${endereco}?html=${VERSAO}`;
    const guardada = await cache?.match(guardadoEm);
    if (guardada) return await guardada.json();
    if (Date.now() < pausadoAte) return SEM_RESPOSTA;
    const consulta = await perguntar(caminho, endereco, chave);
    if (cache && consulta.tipo !== "semResposta") {
      const validade = consulta.tipo === "achou" ? GUARDAR_S : GUARDAR_INEXISTENTE_S;
      depois(cache.put(guardadoEm, new Response(JSON.stringify(consulta), {
        headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${validade}` }
      })));
    }
    return consulta;
  } catch {
    pausadoAte = Date.now() + PAUSA_MS;
    return SEM_RESPOSTA;
  }
}
__name(consultar, "consultar");
__name2(consultar, "consultar");
var HOSPEDEIROS_NAO_INDEXAVEIS = /(^|\.)pages\.dev$/i;
var HOSPEDEIRO_DE_PRODUCAO_DO_PAGES = "viola-libre.pages.dev";
var DOMINIO = "https://violalibre.com.br";
function comMetadados(resposta, seoDoEndereco, consulta) {
  const inexistente = consulta.tipo === "inexistente";
  const pagina = consulta.tipo === "achou" ? consulta.conteudo : null;
  const seo = pagina?.seo ?? seoDoEndereco;
  const noindex = inexistente || seo.noindex;
  const titulo = fullTitle(seo.title);
  const url = absoluteUrl(seo.path);
  const conteudo = /* @__PURE__ */ __name2((valor) => ({ element: /* @__PURE__ */ __name2((el) => el.setAttribute("content", valor), "element") }), "conteudo");
  const reescrita = new HTMLRewriter().on("title", { element: /* @__PURE__ */ __name2((el) => el.setInnerContent(titulo), "element") }).on('link[rel="canonical"]', { element: /* @__PURE__ */ __name2((el) => el.setAttribute("href", url), "element") }).on('meta[name="description"]', conteudo(seo.description)).on('meta[property="og:title"]', conteudo(titulo)).on('meta[property="og:description"]', conteudo(seo.description)).on('meta[property="og:url"]', conteudo(url)).on('meta[name="twitter:title"]', conteudo(titulo)).on('meta[name="twitter:description"]', conteudo(seo.description));
  const dados = noindex ? null : dadosDoCaminho(seo.path);
  if (noindex || dados) {
    reescrita.on("head", {
      element: /* @__PURE__ */ __name2((el) => {
        if (noindex) el.append('<meta name="robots" content="noindex, follow">', { html: true });
        if (dados) el.append(`<link rel="alternate" type="application/json" href="${encodeURI(decodeURI(dados))}">`, { html: true });
      }, "element")
    });
  }
  if (pagina) {
    reescrita.on("#root", {
      element: /* @__PURE__ */ __name2((el) => el.append(`<!--conteudo-->${pagina.html}<!--/conteudo-->`, { html: true }), "element")
    });
  }
  const pronta = reescrita.transform(resposta);
  return inexistente ? new Response(pronta.body, { status: 404, headers: pronta.headers }) : pronta;
}
__name(comMetadados, "comMetadados");
__name2(comMetadados, "comMetadados");
var onRequest = /* @__PURE__ */ __name2(async (context2) => {
  let url;
  try {
    url = new URL(context2.request.url);
  } catch {
    return context2.next();
  }
  if (url.hostname.toLowerCase() === HOSPEDEIRO_DE_PRODUCAO_DO_PAGES) {
    return Response.redirect(DOMINIO + url.pathname + url.search, 301);
  }
  const seo = seoDoCaminho(url.pathname);
  const [original, consulta] = await Promise.all([
    context2.next(),
    seo && !seo.noindex && ["GET", "HEAD"].includes(context2.request.method) ? consultar(seo.path, context2.env.VIOLA_SITE_KEY, context2.waitUntil.bind(context2)) : { tipo: "semResposta" }
  ]);
  const ehPagina = original.status === 200 && original.headers.get("content-type")?.includes("text/html");
  const resposta = seo && ehPagina ? comMetadados(original, seo, consulta) : original;
  if (!HOSPEDEIROS_NAO_INDEXAVEIS.test(url.hostname)) return resposta;
  const comMarca = new Response(resposta.body, resposta);
  comMarca.headers.set("X-Robots-Tag", "noindex, follow");
  return comMarca;
}, "onRequest");
var routes = [
  {
    routePath: "/",
    mountPath: "/",
    method: "",
    middlewares: [onRequest],
    modules: []
  }
];
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str.length) {
        var code = str.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count3 = 1;
      var pattern = "";
      var j = i + 1;
      if (str[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str.length) {
        if (str[j] === "\\") {
          pattern += str[j++] + str[j++];
          continue;
        }
        if (str[j] === ")") {
          count3--;
          if (count3 === 0) {
            j++;
            break;
          }
        } else if (str[j] === "(") {
          count3++;
          if (str[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str[j++];
      }
      if (count3)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
__name(lexer, "lexer");
__name2(lexer, "lexer");
function parse(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a = options.prefixes, prefixes = _a === void 0 ? "./" : _a, _b = options.delimiter, delimiter = _b === void 0 ? "/#?" : _b;
  var result = [];
  var key = 0;
  var i = 0;
  var path = "";
  var tryConsume = /* @__PURE__ */ __name2(function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  }, "tryConsume");
  var mustConsume = /* @__PURE__ */ __name2(function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a2 = tokens[i], nextType = _a2.type, index = _a2.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  }, "mustConsume");
  var consumeText = /* @__PURE__ */ __name2(function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  }, "consumeText");
  var isSafe = /* @__PURE__ */ __name2(function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  }, "isSafe");
  var safePattern = /* @__PURE__ */ __name2(function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  }, "safePattern");
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path += prefix;
        prefix = "";
      }
      if (path) {
        result.push(path);
        path = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path += value;
      continue;
    }
    if (path) {
      result.push(path);
      path = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
__name(parse, "parse");
__name2(parse, "parse");
function match(str, options) {
  var keys = [];
  var re = pathToRegexp(str, keys, options);
  return regexpToFunction(re, keys, options);
}
__name(match, "match");
__name2(match, "match");
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.decode, decode = _a === void 0 ? function(x) {
    return x;
  } : _a;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = /* @__PURE__ */ __name2(function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    }, "_loop_1");
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path, index, params };
  };
}
__name(regexpToFunction, "regexpToFunction");
__name2(regexpToFunction, "regexpToFunction");
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
__name(escapeString, "escapeString");
__name2(escapeString, "escapeString");
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
__name(flags, "flags");
__name2(flags, "flags");
function regexpToRegexp(path, keys) {
  if (!keys)
    return path;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path.source);
  }
  return path;
}
__name(regexpToRegexp, "regexpToRegexp");
__name2(regexpToRegexp, "regexpToRegexp");
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path) {
    return pathToRegexp(path, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
__name(arrayToRegexp, "arrayToRegexp");
__name2(arrayToRegexp, "arrayToRegexp");
function stringToRegexp(path, keys, options) {
  return tokensToRegexp(parse(path, options), keys, options);
}
__name(stringToRegexp, "stringToRegexp");
__name2(stringToRegexp, "stringToRegexp");
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.strict, strict = _a === void 0 ? false : _a, _b = options.start, start = _b === void 0 ? true : _b, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route += "".concat(delimiterRe, "?");
    route += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route, flags(options));
}
__name(tokensToRegexp, "tokensToRegexp");
__name2(tokensToRegexp, "tokensToRegexp");
function pathToRegexp(path, keys, options) {
  if (path instanceof RegExp)
    return regexpToRegexp(path, keys);
  if (Array.isArray(path))
    return arrayToRegexp(path, keys, options);
  return stringToRegexp(path, keys, options);
}
__name(pathToRegexp, "pathToRegexp");
__name2(pathToRegexp, "pathToRegexp");
var escapeRegex = /[.+?^${}()|[\]\\]/g;
function getOriginalPathPrefix(requestPath, normalizedPrefix) {
  let end = 0;
  for (let index = 0; index < normalizedPrefix.length; index++) {
    end++;
    if (normalizedPrefix[index] === "/") {
      while (requestPath[end] === "/") {
        end++;
      }
    }
  }
  return requestPath.slice(0, end);
}
__name(getOriginalPathPrefix, "getOriginalPathPrefix");
__name2(getOriginalPathPrefix, "getOriginalPathPrefix");
function* executeRequest(request) {
  const requestPath = new URL(request.url).pathname;
  const normalizedRequestPath = requestPath.replace(/\/+/g, "/");
  for (const route of [...routes].reverse()) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath) || routeMatcher(normalizedRequestPath);
    const originalMountMatch = mountMatcher(requestPath);
    const mountMatchResult = originalMountMatch || mountMatcher(normalizedRequestPath);
    if (matchResult && mountMatchResult) {
      const path = originalMountMatch ? originalMountMatch.path : getOriginalPathPrefix(requestPath, mountMatchResult.path);
      for (const handler of route.middlewares.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path
        };
      }
    }
  }
  for (const route of routes) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: true
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult && route.modules.length) {
      for (const handler of route.modules.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: matchResult.path
        };
      }
      break;
    }
  }
}
__name(executeRequest, "executeRequest");
__name2(executeRequest, "executeRequest");
var pages_template_worker_default = {
  async fetch(originalRequest, env2, workerContext) {
    let request = originalRequest;
    const handlerIterator = executeRequest(request);
    let data = {};
    let isFailOpen = false;
    const next = /* @__PURE__ */ __name2(async (input, init) => {
      if (input !== void 0) {
        let url = input;
        if (typeof input === "string") {
          url = new URL(input, request.url).toString();
        }
        request = new Request(url, init);
      }
      const result = handlerIterator.next();
      if (result.done === false) {
        const { handler, params, path } = result.value;
        const context2 = {
          request: new Request(request.clone()),
          functionPath: path,
          next,
          params,
          get data() {
            return data;
          },
          set data(value) {
            if (typeof value !== "object" || value === null) {
              throw new Error("context.data must be an object");
            }
            data = value;
          },
          env: env2,
          waitUntil: workerContext.waitUntil.bind(workerContext),
          passThroughOnException: /* @__PURE__ */ __name2(() => {
            isFailOpen = true;
          }, "passThroughOnException")
        };
        const response = await handler(context2);
        if (!(response instanceof Response)) {
          throw new Error("Your Pages function should return a Response");
        }
        return cloneResponse(response);
      } else if ("ASSETS") {
        const response = await env2["ASSETS"].fetch(request);
        return cloneResponse(response);
      } else {
        const response = await fetch(request);
        return cloneResponse(response);
      }
    }, "next");
    try {
      return await next();
    } catch (error3) {
      if (isFailOpen) {
        const response = await env2["ASSETS"].fetch(request);
        return cloneResponse(response);
      }
      throw error3;
    }
  }
};
var cloneResponse = /* @__PURE__ */ __name2((response) => (
  // https://fetch.spec.whatwg.org/#null-body-status
  new Response(
    [101, 204, 205, 304].includes(response.status) ? null : response.body,
    response
  )
), "cloneResponse");
var drainBody = /* @__PURE__ */ __name2(async (request, env2, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env2);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
__name2(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name2(async (request, env2, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env2);
  } catch (e) {
    const error3 = reduceError(e);
    const body = JSON.stringify(error3);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = pages_template_worker_default;
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
__name2(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env2, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env2, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
__name2(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env2, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env2, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");
__name2(__facade_invoke__, "__facade_invoke__");
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  static {
    __name(this, "___Facade_ScheduledController__");
  }
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name2(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name2(function(request, env2, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env2, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env2, ctx) {
      const dispatcher = /* @__PURE__ */ __name2(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env2, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env2, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
__name2(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name2((request, env2, ctx) => {
      this.env = env2;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name2((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
__name2(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;

// ../../.npm/_npx/d77349f55c2be1c0/node_modules/wrangler/templates/pages-dev-util.ts
function isRoutingRuleMatch(pathname, routingRule) {
  if (!pathname) {
    throw new Error("Pathname is undefined.");
  }
  if (!routingRule) {
    throw new Error("Routing rule is undefined.");
  }
  const ruleRegExp = transformRoutingRuleToRegExp(routingRule);
  return pathname.match(ruleRegExp) !== null;
}
__name(isRoutingRuleMatch, "isRoutingRuleMatch");
function transformRoutingRuleToRegExp(rule) {
  let transformedRule;
  if (rule === "/" || rule === "/*") {
    transformedRule = rule;
  } else if (rule.endsWith("/*")) {
    transformedRule = `${rule.substring(0, rule.length - 2)}(/*)?`;
  } else if (rule.endsWith("/")) {
    transformedRule = `${rule.substring(0, rule.length - 1)}(/)?`;
  } else if (rule.endsWith("*")) {
    transformedRule = rule;
  } else {
    transformedRule = `${rule}(/)?`;
  }
  transformedRule = `^${transformedRule.replaceAll(/\./g, "\\.").replaceAll(/\*/g, ".*")}$`;
  return new RegExp(transformedRule);
}
__name(transformRoutingRuleToRegExp, "transformRoutingRuleToRegExp");

// .wrangler/tmp/pages-7XzgjV/b0aogalx3v.js
var define_ROUTES_default = {
  version: 1,
  include: ["/*"],
  exclude: [
    "/assets/*",
    "/source/*",
    "/sw.js",
    "/robots.txt",
    "/sitemap.xml",
    "/sitemap-1.xml",
    "/sitemap-2.xml",
    "/sitemap-3.xml",
    "/sitemap-4.xml",
    "/sitemap-5.xml",
    "/llms.txt",
    "/BingSiteAuth.xml",
    "/jslicense.html",
    "/site.webmanifest",
    "/icons.svg",
    "/favicon.ico",
    "/favicon-16x16.png",
    "/favicon-32x32.png",
    "/apple-touch-icon.png",
    "/android-chrome-192x192.png",
    "/android-chrome-512x512.png"
  ]
};
var routes2 = define_ROUTES_default;
var pages_dev_pipeline_default = {
  fetch(request, env2, context2) {
    const { pathname } = new URL(request.url);
    for (const exclude of routes2.exclude) {
      if (isRoutingRuleMatch(pathname, exclude)) {
        return env2.ASSETS.fetch(request);
      }
    }
    for (const include of routes2.include) {
      if (isRoutingRuleMatch(pathname, include)) {
        const workerAsHandler = middleware_loader_entry_default;
        if (workerAsHandler.fetch === void 0) {
          throw new TypeError("Entry point missing `fetch` handler");
        }
        return workerAsHandler.fetch(request, env2, context2);
      }
    }
    return env2.ASSETS.fetch(request);
  }
};

// ../../.npm/_npx/d77349f55c2be1c0/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody2 = /* @__PURE__ */ __name(async (request, env2, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env2);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default2 = drainBody2;

// ../../.npm/_npx/d77349f55c2be1c0/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError2(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError2(e.cause)
  };
}
__name(reduceError2, "reduceError");
var jsonError2 = /* @__PURE__ */ __name(async (request, env2, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env2);
  } catch (e) {
    const error3 = reduceError2(e);
    const body = JSON.stringify(error3);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default2 = jsonError2;

// .wrangler/tmp/bundle-IQ2fTP/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__2 = [
  middleware_ensure_req_body_drained_default2,
  middleware_miniflare3_json_error_default2
];
var middleware_insertion_facade_default2 = pages_dev_pipeline_default;

// ../../.npm/_npx/d77349f55c2be1c0/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__2 = [];
function __facade_register__2(...args) {
  __facade_middleware__2.push(...args.flat());
}
__name(__facade_register__2, "__facade_register__");
function __facade_invokeChain__2(request, env2, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__2(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env2, ctx, middlewareCtx);
}
__name(__facade_invokeChain__2, "__facade_invokeChain__");
function __facade_invoke__2(request, env2, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__2(request, env2, ctx, dispatch, [
    ...__facade_middleware__2,
    finalMiddleware
  ]);
}
__name(__facade_invoke__2, "__facade_invoke__");

// .wrangler/tmp/bundle-IQ2fTP/middleware-loader.entry.ts
var __Facade_ScheduledController__2 = class ___Facade_ScheduledController__2 {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__2)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler2(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__2 === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__2.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__2) {
    __facade_register__2(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env2, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env2, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env2, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__2(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env2, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__2(request, env2, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler2, "wrapExportedHandler");
function wrapWorkerEntrypoint2(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__2 === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__2.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__2) {
    __facade_register__2(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env2, ctx) => {
      this.env = env2;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__2(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__2(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint2, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY2;
if (typeof middleware_insertion_facade_default2 === "object") {
  WRAPPED_ENTRY2 = wrapExportedHandler2(middleware_insertion_facade_default2);
} else if (typeof middleware_insertion_facade_default2 === "function") {
  WRAPPED_ENTRY2 = wrapWorkerEntrypoint2(middleware_insertion_facade_default2);
}
var middleware_loader_entry_default2 = WRAPPED_ENTRY2;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__2 as __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default2 as default
};
//# sourceMappingURL=b0aogalx3v.js.map
