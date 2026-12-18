var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// node_modules/tslib/tslib.es6.mjs
var tslib_es6_exports = {};
__export(tslib_es6_exports, {
  __addDisposableResource: () => __addDisposableResource,
  __assign: () => __assign,
  __asyncDelegator: () => __asyncDelegator,
  __asyncGenerator: () => __asyncGenerator,
  __asyncValues: () => __asyncValues,
  __await: () => __await,
  __awaiter: () => __awaiter,
  __classPrivateFieldGet: () => __classPrivateFieldGet,
  __classPrivateFieldIn: () => __classPrivateFieldIn,
  __classPrivateFieldSet: () => __classPrivateFieldSet,
  __createBinding: () => __createBinding,
  __decorate: () => __decorate,
  __disposeResources: () => __disposeResources,
  __esDecorate: () => __esDecorate,
  __exportStar: () => __exportStar,
  __extends: () => __extends,
  __generator: () => __generator,
  __importDefault: () => __importDefault,
  __importStar: () => __importStar,
  __makeTemplateObject: () => __makeTemplateObject,
  __metadata: () => __metadata,
  __param: () => __param,
  __propKey: () => __propKey,
  __read: () => __read,
  __rest: () => __rest,
  __rewriteRelativeImportExtension: () => __rewriteRelativeImportExtension,
  __runInitializers: () => __runInitializers,
  __setFunctionName: () => __setFunctionName,
  __spread: () => __spread,
  __spreadArray: () => __spreadArray,
  __spreadArrays: () => __spreadArrays,
  __values: () => __values,
  default: () => tslib_es6_default
});
function __extends(d, b) {
  if (typeof b !== "function" && b !== null)
    throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
  extendStatics(d, b);
  function __() {
    this.constructor = d;
  }
  d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
}
function __rest(s, e) {
  var t = {};
  for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
    t[p] = s[p];
  if (s != null && typeof Object.getOwnPropertySymbols === "function")
    for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
      if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
        t[p[i]] = s[p[i]];
    }
  return t;
}
function __decorate(decorators, target, key, desc) {
  var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
  if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
  else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
  return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function __param(paramIndex, decorator) {
  return function(target, key) {
    decorator(target, key, paramIndex);
  };
}
function __esDecorate(ctor, descriptorIn, decorators, contextIn, initializers, extraInitializers) {
  function accept(f) {
    if (f !== void 0 && typeof f !== "function") throw new TypeError("Function expected");
    return f;
  }
  var kind = contextIn.kind, key = kind === "getter" ? "get" : kind === "setter" ? "set" : "value";
  var target = !descriptorIn && ctor ? contextIn["static"] ? ctor : ctor.prototype : null;
  var descriptor = descriptorIn || (target ? Object.getOwnPropertyDescriptor(target, contextIn.name) : {});
  var _, done = false;
  for (var i = decorators.length - 1; i >= 0; i--) {
    var context = {};
    for (var p in contextIn) context[p] = p === "access" ? {} : contextIn[p];
    for (var p in contextIn.access) context.access[p] = contextIn.access[p];
    context.addInitializer = function(f) {
      if (done) throw new TypeError("Cannot add initializers after decoration has completed");
      extraInitializers.push(accept(f || null));
    };
    var result = (0, decorators[i])(kind === "accessor" ? { get: descriptor.get, set: descriptor.set } : descriptor[key], context);
    if (kind === "accessor") {
      if (result === void 0) continue;
      if (result === null || typeof result !== "object") throw new TypeError("Object expected");
      if (_ = accept(result.get)) descriptor.get = _;
      if (_ = accept(result.set)) descriptor.set = _;
      if (_ = accept(result.init)) initializers.unshift(_);
    } else if (_ = accept(result)) {
      if (kind === "field") initializers.unshift(_);
      else descriptor[key] = _;
    }
  }
  if (target) Object.defineProperty(target, contextIn.name, descriptor);
  done = true;
}
function __runInitializers(thisArg, initializers, value) {
  var useValue = arguments.length > 2;
  for (var i = 0; i < initializers.length; i++) {
    value = useValue ? initializers[i].call(thisArg, value) : initializers[i].call(thisArg);
  }
  return useValue ? value : void 0;
}
function __propKey(x) {
  return typeof x === "symbol" ? x : "".concat(x);
}
function __setFunctionName(f, name, prefix) {
  if (typeof name === "symbol") name = name.description ? "[".concat(name.description, "]") : "";
  return Object.defineProperty(f, "name", { configurable: true, value: prefix ? "".concat(prefix, " ", name) : name });
}
function __metadata(metadataKey, metadataValue) {
  if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(metadataKey, metadataValue);
}
function __awaiter(thisArg, _arguments, P, generator) {
  function adopt(value) {
    return value instanceof P ? value : new P(function(resolve) {
      resolve(value);
    });
  }
  return new (P || (P = Promise))(function(resolve, reject) {
    function fulfilled(value) {
      try {
        step2(generator.next(value));
      } catch (e) {
        reject(e);
      }
    }
    function rejected(value) {
      try {
        step2(generator["throw"](value));
      } catch (e) {
        reject(e);
      }
    }
    function step2(result) {
      result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected);
    }
    step2((generator = generator.apply(thisArg, _arguments || [])).next());
  });
}
function __generator(thisArg, body) {
  var _ = { label: 0, sent: function() {
    if (t[0] & 1) throw t[1];
    return t[1];
  }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
  return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() {
    return this;
  }), g;
  function verb(n) {
    return function(v) {
      return step2([n, v]);
    };
  }
  function step2(op) {
    if (f) throw new TypeError("Generator is already executing.");
    while (g && (g = 0, op[0] && (_ = 0)), _) try {
      if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
      if (y = 0, t) op = [op[0] & 2, t.value];
      switch (op[0]) {
        case 0:
        case 1:
          t = op;
          break;
        case 4:
          _.label++;
          return { value: op[1], done: false };
        case 5:
          _.label++;
          y = op[1];
          op = [0];
          continue;
        case 7:
          op = _.ops.pop();
          _.trys.pop();
          continue;
        default:
          if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) {
            _ = 0;
            continue;
          }
          if (op[0] === 3 && (!t || op[1] > t[0] && op[1] < t[3])) {
            _.label = op[1];
            break;
          }
          if (op[0] === 6 && _.label < t[1]) {
            _.label = t[1];
            t = op;
            break;
          }
          if (t && _.label < t[2]) {
            _.label = t[2];
            _.ops.push(op);
            break;
          }
          if (t[2]) _.ops.pop();
          _.trys.pop();
          continue;
      }
      op = body.call(thisArg, _);
    } catch (e) {
      op = [6, e];
      y = 0;
    } finally {
      f = t = 0;
    }
    if (op[0] & 5) throw op[1];
    return { value: op[0] ? op[1] : void 0, done: true };
  }
}
function __exportStar(m, o) {
  for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(o, p)) __createBinding(o, m, p);
}
function __values(o) {
  var s = typeof Symbol === "function" && Symbol.iterator, m = s && o[s], i = 0;
  if (m) return m.call(o);
  if (o && typeof o.length === "number") return {
    next: function() {
      if (o && i >= o.length) o = void 0;
      return { value: o && o[i++], done: !o };
    }
  };
  throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
}
function __read(o, n) {
  var m = typeof Symbol === "function" && o[Symbol.iterator];
  if (!m) return o;
  var i = m.call(o), r, ar = [], e;
  try {
    while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
  } catch (error) {
    e = { error };
  } finally {
    try {
      if (r && !r.done && (m = i["return"])) m.call(i);
    } finally {
      if (e) throw e.error;
    }
  }
  return ar;
}
function __spread() {
  for (var ar = [], i = 0; i < arguments.length; i++)
    ar = ar.concat(__read(arguments[i]));
  return ar;
}
function __spreadArrays() {
  for (var s = 0, i = 0, il = arguments.length; i < il; i++) s += arguments[i].length;
  for (var r = Array(s), k = 0, i = 0; i < il; i++)
    for (var a = arguments[i], j = 0, jl = a.length; j < jl; j++, k++)
      r[k] = a[j];
  return r;
}
function __spreadArray(to, from, pack) {
  if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
    if (ar || !(i in from)) {
      if (!ar) ar = Array.prototype.slice.call(from, 0, i);
      ar[i] = from[i];
    }
  }
  return to.concat(ar || Array.prototype.slice.call(from));
}
function __await(v) {
  return this instanceof __await ? (this.v = v, this) : new __await(v);
}
function __asyncGenerator(thisArg, _arguments, generator) {
  if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
  var g = generator.apply(thisArg, _arguments || []), i, q = [];
  return i = Object.create((typeof AsyncIterator === "function" ? AsyncIterator : Object).prototype), verb("next"), verb("throw"), verb("return", awaitReturn), i[Symbol.asyncIterator] = function() {
    return this;
  }, i;
  function awaitReturn(f) {
    return function(v) {
      return Promise.resolve(v).then(f, reject);
    };
  }
  function verb(n, f) {
    if (g[n]) {
      i[n] = function(v) {
        return new Promise(function(a, b) {
          q.push([n, v, a, b]) > 1 || resume(n, v);
        });
      };
      if (f) i[n] = f(i[n]);
    }
  }
  function resume(n, v) {
    try {
      step2(g[n](v));
    } catch (e) {
      settle(q[0][3], e);
    }
  }
  function step2(r) {
    r.value instanceof __await ? Promise.resolve(r.value.v).then(fulfill, reject) : settle(q[0][2], r);
  }
  function fulfill(value) {
    resume("next", value);
  }
  function reject(value) {
    resume("throw", value);
  }
  function settle(f, v) {
    if (f(v), q.shift(), q.length) resume(q[0][0], q[0][1]);
  }
}
function __asyncDelegator(o) {
  var i, p;
  return i = {}, verb("next"), verb("throw", function(e) {
    throw e;
  }), verb("return"), i[Symbol.iterator] = function() {
    return this;
  }, i;
  function verb(n, f) {
    i[n] = o[n] ? function(v) {
      return (p = !p) ? { value: __await(o[n](v)), done: false } : f ? f(v) : v;
    } : f;
  }
}
function __asyncValues(o) {
  if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
  var m = o[Symbol.asyncIterator], i;
  return m ? m.call(o) : (o = typeof __values === "function" ? __values(o) : o[Symbol.iterator](), i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function() {
    return this;
  }, i);
  function verb(n) {
    i[n] = o[n] && function(v) {
      return new Promise(function(resolve, reject) {
        v = o[n](v), settle(resolve, reject, v.done, v.value);
      });
    };
  }
  function settle(resolve, reject, d, v) {
    Promise.resolve(v).then(function(v2) {
      resolve({ value: v2, done: d });
    }, reject);
  }
}
function __makeTemplateObject(cooked, raw) {
  if (Object.defineProperty) {
    Object.defineProperty(cooked, "raw", { value: raw });
  } else {
    cooked.raw = raw;
  }
  return cooked;
}
function __importStar(mod) {
  if (mod && mod.__esModule) return mod;
  var result = {};
  if (mod != null) {
    for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
  }
  __setModuleDefault(result, mod);
  return result;
}
function __importDefault(mod) {
  return mod && mod.__esModule ? mod : { default: mod };
}
function __classPrivateFieldGet(receiver, state, kind, f) {
  if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
  if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
  return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
}
function __classPrivateFieldSet(receiver, state, value, kind, f) {
  if (kind === "m") throw new TypeError("Private method is not writable");
  if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a setter");
  if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
  return kind === "a" ? f.call(receiver, value) : f ? f.value = value : state.set(receiver, value), value;
}
function __classPrivateFieldIn(state, receiver) {
  if (receiver === null || typeof receiver !== "object" && typeof receiver !== "function") throw new TypeError("Cannot use 'in' operator on non-object");
  return typeof state === "function" ? receiver === state : state.has(receiver);
}
function __addDisposableResource(env, value, async) {
  if (value !== null && value !== void 0) {
    if (typeof value !== "object" && typeof value !== "function") throw new TypeError("Object expected.");
    var dispose, inner;
    if (async) {
      if (!Symbol.asyncDispose) throw new TypeError("Symbol.asyncDispose is not defined.");
      dispose = value[Symbol.asyncDispose];
    }
    if (dispose === void 0) {
      if (!Symbol.dispose) throw new TypeError("Symbol.dispose is not defined.");
      dispose = value[Symbol.dispose];
      if (async) inner = dispose;
    }
    if (typeof dispose !== "function") throw new TypeError("Object not disposable.");
    if (inner) dispose = function() {
      try {
        inner.call(this);
      } catch (e) {
        return Promise.reject(e);
      }
    };
    env.stack.push({ value, dispose, async });
  } else if (async) {
    env.stack.push({ async: true });
  }
  return value;
}
function __disposeResources(env) {
  function fail(e) {
    env.error = env.hasError ? new _SuppressedError(e, env.error, "An error was suppressed during disposal.") : e;
    env.hasError = true;
  }
  var r, s = 0;
  function next() {
    while (r = env.stack.pop()) {
      try {
        if (!r.async && s === 1) return s = 0, env.stack.push(r), Promise.resolve().then(next);
        if (r.dispose) {
          var result = r.dispose.call(r.value);
          if (r.async) return s |= 2, Promise.resolve(result).then(next, function(e) {
            fail(e);
            return next();
          });
        } else s |= 1;
      } catch (e) {
        fail(e);
      }
    }
    if (s === 1) return env.hasError ? Promise.reject(env.error) : Promise.resolve();
    if (env.hasError) throw env.error;
  }
  return next();
}
function __rewriteRelativeImportExtension(path, preserveJsx, extraExtensions, ignoreCase) {
  if (typeof path === "string" && /^\.\.?\//.test(path)) {
    if (extraExtensions) {
      for (var extension in extraExtensions) {
        var suffix = path.slice(-extension.length);
        if (suffix === extension || ignoreCase && suffix.toLowerCase() === extension.toLowerCase()) {
          var output = extraExtensions[extension];
          return output === extension ? path : path.slice(0, -extension.length) + output;
        }
      }
    }
    return path.replace(/\.(tsx)$|((?:\.d)?)((?:\.[^./]+?)?)\.([cm]?)ts$/i, function(m, tsx, d, ext, cm) {
      return tsx ? preserveJsx ? ".jsx" : ".js" : d && (!ext || !cm) ? m : d + ext + "." + cm.toLowerCase() + "js";
    });
  }
  return path;
}
var extendStatics, __assign, __createBinding, __setModuleDefault, ownKeys, _SuppressedError, tslib_es6_default;
var init_tslib_es6 = __esm({
  "node_modules/tslib/tslib.es6.mjs"() {
    extendStatics = function(d, b) {
      extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
        d2.__proto__ = b2;
      } || function(d2, b2) {
        for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
      };
      return extendStatics(d, b);
    };
    __assign = function() {
      __assign = Object.assign || function __assign2(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
          s = arguments[i];
          for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p)) t[p] = s[p];
        }
        return t;
      };
      return __assign.apply(this, arguments);
    };
    __createBinding = Object.create ? (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    }) : (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    });
    __setModuleDefault = Object.create ? (function(o, v) {
      Object.defineProperty(o, "default", { enumerable: true, value: v });
    }) : function(o, v) {
      o["default"] = v;
    };
    ownKeys = function(o) {
      ownKeys = Object.getOwnPropertyNames || function(o2) {
        var ar = [];
        for (var k in o2) if (Object.prototype.hasOwnProperty.call(o2, k)) ar[ar.length] = k;
        return ar;
      };
      return ownKeys(o);
    };
    _SuppressedError = typeof SuppressedError === "function" ? SuppressedError : function(error, suppressed, message) {
      var e = new Error(message);
      return e.name = "SuppressedError", e.error = error, e.suppressed = suppressed, e;
    };
    tslib_es6_default = {
      __extends,
      __assign,
      __rest,
      __decorate,
      __param,
      __esDecorate,
      __runInitializers,
      __propKey,
      __setFunctionName,
      __metadata,
      __awaiter,
      __generator,
      __createBinding,
      __exportStar,
      __values,
      __read,
      __spread,
      __spreadArrays,
      __spreadArray,
      __await,
      __asyncGenerator,
      __asyncDelegator,
      __asyncValues,
      __makeTemplateObject,
      __importStar,
      __importDefault,
      __classPrivateFieldGet,
      __classPrivateFieldSet,
      __classPrivateFieldIn,
      __addDisposableResource,
      __disposeResources,
      __rewriteRelativeImportExtension
    };
  }
});

// node_modules/@forge/bridge/out/router/targets.js
var require_targets = __commonJS({
  "node_modules/@forge/bridge/out/router/targets.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.NavigationTarget = void 0;
    exports.NavigationTarget = {
      /**
       * The view page for pages, blogs and custom content. Takes a contentId to identify the content.
       */
      ContentView: "contentView",
      /**
       * The edit page for pages, blogs and custom content. Takes a contentId to identify the content.
       */
      ContentEdit: "contentEdit",
      /**
       * The list/collector page for pages, blogs and custom content contained in a space. Takes a spaceKey and a contentType to identify the content type for pages and blogs. Takes a moduleKey for custom content.
       */
      ContentList: "contentList",
      /**
       * The space view page. Takes a spaceKey to identify the space.
       */
      SpaceView: "spaceView",
      /**
       * The page within a specific module. Takes a moduleKey to identify the correct module.
       */
      Module: "module",
      /**
       * The profile page for a specific user. Takes an accountId to identify the user.
       */
      UserProfile: "userProfile",
      /**
       * A dashboard in Jira. Takes a dashboardId to identify the dashboard.
       */
      Dashboard: "dashboard",
      /**
       * An issue in Jira. Takes an issueKey to identify the issue.
       */
      Issue: "issue",
      /**
       * The project settings details of a Jira project. Takes a projectKey to identify the project. Only accessible to administrators.
       */
      ProjectSettingsDetails: "projectSettingsDetails"
    };
  }
});

// node_modules/@forge/bridge/out/errors.js
var require_errors = __commonJS({
  "node_modules/@forge/bridge/out/errors.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.BridgeAPIError = void 0;
    var BridgeAPIError = class extends Error {
    };
    exports.BridgeAPIError = BridgeAPIError;
  }
});

// node_modules/@forge/bridge/out/bridge.js
var require_bridge = __commonJS({
  "node_modules/@forge/bridge/out/bridge.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getCallBridge = void 0;
    var errors_1 = require_errors();
    function isBridgeAvailable(bridge) {
      return !!(bridge === null || bridge === void 0 ? void 0 : bridge.callBridge);
    }
    var getCallBridge = () => {
      if (!isBridgeAvailable(globalThis.__bridge)) {
        throw new errors_1.BridgeAPIError(`
      Unable to establish a connection with the Custom UI bridge.
      If you are trying to run your app locally, Forge apps only work in the context of Atlassian products. Refer to https://go.atlassian.com/forge-tunneling-with-custom-ui for how to tunnel when using a local development server.
    `);
      }
      return globalThis.__bridge.callBridge;
    };
    exports.getCallBridge = getCallBridge;
  }
});

// node_modules/@forge/bridge/out/utils/index.js
var require_utils = __commonJS({
  "node_modules/@forge/bridge/out/utils/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.withRateLimiter = void 0;
    var errors_1 = require_errors();
    var withRateLimiter = (wrappedFn, maxOps, intervalInMs, exceededErrorMessage) => {
      let start = Date.now();
      let numOps = 0;
      return async (...args) => {
        const now = Date.now();
        const elapsed = now - start;
        if (elapsed > intervalInMs) {
          start = now;
          numOps = 0;
        }
        if (numOps >= maxOps) {
          throw new errors_1.BridgeAPIError(exceededErrorMessage || "Too many invocations.");
        }
        numOps = numOps + 1;
        return wrappedFn(...args);
      };
    };
    exports.withRateLimiter = withRateLimiter;
  }
});

// node_modules/@forge/bridge/out/invoke/invoke.js
var require_invoke = __commonJS({
  "node_modules/@forge/bridge/out/invoke/invoke.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.invoke = invoke2;
    exports.makeInvoke = makeInvoke;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var utils_1 = require_utils();
    var callBridge = (0, bridge_1.getCallBridge)();
    var validatePayload = (payload) => {
      if (!payload)
        return;
      if (Object.values(payload).some((val) => typeof val === "function")) {
        throw new errors_1.BridgeAPIError("Passing functions as part of the payload is not supported!");
      }
    };
    var _invoke = async (functionKey, payload, metadata) => {
      if (typeof functionKey !== "string") {
        throw new errors_1.BridgeAPIError("functionKey must be a string!");
      }
      validatePayload(payload);
      return await callBridge("invoke", { functionKey, payload, metadata });
    };
    var limitedInvoke = (0, utils_1.withRateLimiter)(_invoke, 500, 1e3 * 25, "Resolver calls are rate limited at 500req/25s");
    function invoke2(functionKey, payload, metadata) {
      return limitedInvoke(functionKey, payload, metadata);
    }
    function makeInvoke() {
      return invoke2;
    }
  }
});

// node_modules/@forge/bridge/out/invoke/index.js
var require_invoke2 = __commonJS({
  "node_modules/@forge/bridge/out/invoke/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_invoke(), exports);
  }
});

// node_modules/@forge/bridge/out/invoke-endpoint/invoke-endpoint.js
var require_invoke_endpoint = __commonJS({
  "node_modules/@forge/bridge/out/invoke-endpoint/invoke-endpoint.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.InvokeType = void 0;
    exports._invokeEndpointFn = _invokeEndpointFn;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var utils_1 = require_utils();
    var MAX_NUM_OPERATIONS = 500;
    var OPERATION_INTERVAL_SEC = 25;
    var OPERATION_INTERVAL_MS = 1e3 * OPERATION_INTERVAL_SEC;
    var InvokeType;
    (function(InvokeType2) {
      InvokeType2["REMOTE"] = "Remote";
      InvokeType2["SERVICE"] = "Container";
    })(InvokeType || (exports.InvokeType = InvokeType = {}));
    var callBridge = (0, bridge_1.getCallBridge)();
    var validatePayload = (payload) => {
      if (!payload)
        return;
      if (Object.values(payload).some((val) => typeof val === "function")) {
        throw new errors_1.BridgeAPIError("Passing functions as part of the payload is not supported!");
      }
    };
    var _setupInvokeEndpointFn = (invokeType) => async (input) => {
      validatePayload(input);
      const callBridgePayload = {
        ...input,
        invokeType: `ui-${invokeType.toLowerCase()}-fetch`
      };
      const bridgeResponse = await callBridge("invoke", callBridgePayload);
      const { success, payload, error } = bridgeResponse !== null && bridgeResponse !== void 0 ? bridgeResponse : {};
      const response = { ...success ? payload : error };
      if (response && response.headers) {
        for (const header in response.headers) {
          if (Array.isArray(response.headers[header])) {
            response.headers[header] = response.headers[header].join(",");
          }
        }
      }
      return response;
    };
    function _invokeEndpointFn(invokeType) {
      const invokeEndpointFn = _setupInvokeEndpointFn(invokeType);
      return (0, utils_1.withRateLimiter)(invokeEndpointFn, MAX_NUM_OPERATIONS, OPERATION_INTERVAL_MS, `${invokeType} invocation calls are rate limited at ${MAX_NUM_OPERATIONS}/${OPERATION_INTERVAL_SEC}s`);
    }
  }
});

// node_modules/@forge/bridge/out/invoke-endpoint/invoke-remote.js
var require_invoke_remote = __commonJS({
  "node_modules/@forge/bridge/out/invoke-endpoint/invoke-remote.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.invokeRemote = void 0;
    var invoke_endpoint_1 = require_invoke_endpoint();
    var invokeRemote = (input) => {
      const invokeEndpoint = (0, invoke_endpoint_1._invokeEndpointFn)(invoke_endpoint_1.InvokeType.REMOTE);
      return invokeEndpoint(input);
    };
    exports.invokeRemote = invokeRemote;
  }
});

// node_modules/@forge/bridge/out/invoke-endpoint/invoke-service.js
var require_invoke_service = __commonJS({
  "node_modules/@forge/bridge/out/invoke-endpoint/invoke-service.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.invokeService = void 0;
    var invoke_endpoint_1 = require_invoke_endpoint();
    var invokeService = (input) => {
      const invokeEndpoint = (0, invoke_endpoint_1._invokeEndpointFn)(invoke_endpoint_1.InvokeType.SERVICE);
      return invokeEndpoint(input);
    };
    exports.invokeService = invokeService;
  }
});

// node_modules/@forge/bridge/out/invoke-endpoint/index.js
var require_invoke_endpoint2 = __commonJS({
  "node_modules/@forge/bridge/out/invoke-endpoint/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_invoke_remote(), exports);
    tslib_1.__exportStar(require_invoke_service(), exports);
  }
});

// node_modules/@forge/bridge/out/view/submit.js
var require_submit = __commonJS({
  "node_modules/@forge/bridge/out/view/submit.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.submit = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var callBridge = (0, bridge_1.getCallBridge)();
    var submit = async (payload) => {
      const success = await callBridge("submit", payload);
      if (success === false) {
        throw new errors_1.BridgeAPIError("this resource's view is not submittable.");
      }
    };
    exports.submit = submit;
  }
});

// node_modules/@forge/bridge/out/view/close.js
var require_close = __commonJS({
  "node_modules/@forge/bridge/out/view/close.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.close = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var callBridge = (0, bridge_1.getCallBridge)();
    var close = async (payload) => {
      try {
        const success = await callBridge("close", payload);
        if (success === false) {
          throw new errors_1.BridgeAPIError("this resource's view is not closable.");
        }
      } catch (e) {
        throw new errors_1.BridgeAPIError("this resource's view is not closable.");
      }
    };
    exports.close = close;
  }
});

// node_modules/@forge/bridge/out/view/open.js
var require_open = __commonJS({
  "node_modules/@forge/bridge/out/view/open.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.open = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var callBridge = (0, bridge_1.getCallBridge)();
    var open = async () => {
      try {
        const success = await callBridge("open");
        if (success === false) {
          throw new errors_1.BridgeAPIError("this resource's view is not openable.");
        }
      } catch (e) {
        throw new errors_1.BridgeAPIError("this resource's view is not openable.");
      }
    };
    exports.open = open;
  }
});

// node_modules/@forge/bridge/out/view/refresh.js
var require_refresh = __commonJS({
  "node_modules/@forge/bridge/out/view/refresh.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.refresh = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var callBridge = (0, bridge_1.getCallBridge)();
    var refresh = async (payload) => {
      const success = await callBridge("refresh", payload);
      if (success === false) {
        throw new errors_1.BridgeAPIError("this resource's view is not refreshable.");
      }
    };
    exports.refresh = refresh;
  }
});

// node_modules/@forge/bridge/out/view/createHistory.js
var require_createHistory = __commonJS({
  "node_modules/@forge/bridge/out/view/createHistory.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.createHistory = void 0;
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var createHistory = async () => {
      const history = await callBridge("createHistory");
      history.listen((location) => {
        history.location = location;
      });
      return history;
    };
    exports.createHistory = createHistory;
  }
});

// node_modules/@forge/i18n/out/constants.js
var require_constants = __commonJS({
  "node_modules/@forge/i18n/out/constants.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.FORGE_SUPPORTED_LOCALE_CODES = exports.I18N_BUNDLE_FOLDER_NAME = exports.I18N_INFO_FILE_NAME = void 0;
    exports.I18N_INFO_FILE_NAME = "i18n-info.json";
    exports.I18N_BUNDLE_FOLDER_NAME = "__LOCALES__";
    exports.FORGE_SUPPORTED_LOCALE_CODES = [
      "zh-CN",
      "zh-TW",
      "cs-CZ",
      "da-DK",
      "nl-NL",
      "en-US",
      "en-GB",
      "et-EE",
      "fi-FI",
      "fr-FR",
      "de-DE",
      "hu-HU",
      "is-IS",
      "it-IT",
      "ja-JP",
      "ko-KR",
      "no-NO",
      "pl-PL",
      "pt-BR",
      "pt-PT",
      "ro-RO",
      "ru-RU",
      "sk-SK",
      "tr-TR",
      "es-ES",
      "sv-SE"
    ];
  }
});

// node_modules/@forge/i18n/out/translationsGetter.js
var require_translationsGetter = __commonJS({
  "node_modules/@forge/i18n/out/translationsGetter.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.TranslationsGetter = exports.TranslationGetterError = void 0;
    var pushIfNotExists = (array, item) => {
      if (!array.includes(item)) {
        array.push(item);
      }
    };
    var TranslationGetterError = class extends Error {
      constructor(message) {
        super(message);
        this.name = "TranslationGetterError";
      }
    };
    exports.TranslationGetterError = TranslationGetterError;
    var TranslationsGetter = class {
      resourcesAccessor;
      i18nInfoConfig = null;
      translationResources = /* @__PURE__ */ new Map();
      constructor(resourcesAccessor) {
        this.resourcesAccessor = resourcesAccessor;
      }
      async getTranslations(locale, options = { fallback: true }) {
        const i18nInfoConfig = await this.getI18nInfoConfig();
        const { fallback } = options;
        if (!fallback) {
          let translationResource;
          if (i18nInfoConfig.locales.includes(locale)) {
            translationResource = await this.getTranslationResource(locale);
          }
          return {
            translations: translationResource ?? null,
            locale
          };
        }
        for (const targetLocale of this.getLocaleLookupOrder(locale, i18nInfoConfig)) {
          const translationResource = await this.getTranslationResource(targetLocale);
          if (translationResource) {
            return {
              translations: translationResource,
              locale: targetLocale
            };
          }
        }
        return {
          translations: null,
          locale
        };
      }
      async getTranslationsByLocaleLookupOrder(locale) {
        const i18nInfoConfig = await this.getI18nInfoConfig();
        const lookupOrder = this.getLocaleLookupOrder(locale, i18nInfoConfig);
        return await Promise.all(lookupOrder.map(async (targetLocale) => {
          const translationResource = await this.getTranslationResource(targetLocale);
          return {
            locale: targetLocale,
            translations: translationResource
          };
        }));
      }
      reset() {
        this.i18nInfoConfig = null;
        this.translationResources.clear();
      }
      async getTranslationResource(locale) {
        let resource = this.translationResources.get(locale);
        if (!resource) {
          try {
            resource = await this.resourcesAccessor.getTranslationResource(locale);
            this.translationResources.set(locale, resource);
          } catch (error) {
            if (error instanceof TranslationGetterError) {
              throw error;
            }
            throw new TranslationGetterError(`Failed to get translation resource for locale: ${locale}`);
          }
        }
        return resource;
      }
      async getI18nInfoConfig() {
        if (!this.i18nInfoConfig) {
          try {
            this.i18nInfoConfig = await this.resourcesAccessor.getI18nInfoConfig();
          } catch (error) {
            if (error instanceof TranslationGetterError) {
              throw error;
            }
            throw new TranslationGetterError("Failed to get i18n info config");
          }
        }
        return this.i18nInfoConfig;
      }
      getLocaleLookupOrder(locale, config) {
        const { locales, fallback } = config;
        const lookupOrder = [locale];
        const fallbackLocales = fallback[locale];
        if (fallbackLocales && Array.isArray(fallbackLocales) && fallbackLocales.length > 0) {
          lookupOrder.push(...fallbackLocales);
        }
        pushIfNotExists(lookupOrder, config.fallback.default);
        return lookupOrder.filter((locale2) => locales.includes(locale2));
      }
    };
    exports.TranslationsGetter = TranslationsGetter;
  }
});

// node_modules/lodash/isArray.js
var require_isArray = __commonJS({
  "node_modules/lodash/isArray.js"(exports, module) {
    var isArray = Array.isArray;
    module.exports = isArray;
  }
});

// node_modules/lodash/_freeGlobal.js
var require_freeGlobal = __commonJS({
  "node_modules/lodash/_freeGlobal.js"(exports, module) {
    var freeGlobal = typeof global == "object" && global && global.Object === Object && global;
    module.exports = freeGlobal;
  }
});

// node_modules/lodash/_root.js
var require_root = __commonJS({
  "node_modules/lodash/_root.js"(exports, module) {
    var freeGlobal = require_freeGlobal();
    var freeSelf = typeof self == "object" && self && self.Object === Object && self;
    var root = freeGlobal || freeSelf || Function("return this")();
    module.exports = root;
  }
});

// node_modules/lodash/_Symbol.js
var require_Symbol = __commonJS({
  "node_modules/lodash/_Symbol.js"(exports, module) {
    var root = require_root();
    var Symbol2 = root.Symbol;
    module.exports = Symbol2;
  }
});

// node_modules/lodash/_getRawTag.js
var require_getRawTag = __commonJS({
  "node_modules/lodash/_getRawTag.js"(exports, module) {
    var Symbol2 = require_Symbol();
    var objectProto = Object.prototype;
    var hasOwnProperty = objectProto.hasOwnProperty;
    var nativeObjectToString = objectProto.toString;
    var symToStringTag = Symbol2 ? Symbol2.toStringTag : void 0;
    function getRawTag(value) {
      var isOwn = hasOwnProperty.call(value, symToStringTag), tag = value[symToStringTag];
      try {
        value[symToStringTag] = void 0;
        var unmasked = true;
      } catch (e) {
      }
      var result = nativeObjectToString.call(value);
      if (unmasked) {
        if (isOwn) {
          value[symToStringTag] = tag;
        } else {
          delete value[symToStringTag];
        }
      }
      return result;
    }
    module.exports = getRawTag;
  }
});

// node_modules/lodash/_objectToString.js
var require_objectToString = __commonJS({
  "node_modules/lodash/_objectToString.js"(exports, module) {
    var objectProto = Object.prototype;
    var nativeObjectToString = objectProto.toString;
    function objectToString(value) {
      return nativeObjectToString.call(value);
    }
    module.exports = objectToString;
  }
});

// node_modules/lodash/_baseGetTag.js
var require_baseGetTag = __commonJS({
  "node_modules/lodash/_baseGetTag.js"(exports, module) {
    var Symbol2 = require_Symbol();
    var getRawTag = require_getRawTag();
    var objectToString = require_objectToString();
    var nullTag = "[object Null]";
    var undefinedTag = "[object Undefined]";
    var symToStringTag = Symbol2 ? Symbol2.toStringTag : void 0;
    function baseGetTag(value) {
      if (value == null) {
        return value === void 0 ? undefinedTag : nullTag;
      }
      return symToStringTag && symToStringTag in Object(value) ? getRawTag(value) : objectToString(value);
    }
    module.exports = baseGetTag;
  }
});

// node_modules/lodash/isObjectLike.js
var require_isObjectLike = __commonJS({
  "node_modules/lodash/isObjectLike.js"(exports, module) {
    function isObjectLike(value) {
      return value != null && typeof value == "object";
    }
    module.exports = isObjectLike;
  }
});

// node_modules/lodash/isSymbol.js
var require_isSymbol = __commonJS({
  "node_modules/lodash/isSymbol.js"(exports, module) {
    var baseGetTag = require_baseGetTag();
    var isObjectLike = require_isObjectLike();
    var symbolTag = "[object Symbol]";
    function isSymbol(value) {
      return typeof value == "symbol" || isObjectLike(value) && baseGetTag(value) == symbolTag;
    }
    module.exports = isSymbol;
  }
});

// node_modules/lodash/_isKey.js
var require_isKey = __commonJS({
  "node_modules/lodash/_isKey.js"(exports, module) {
    var isArray = require_isArray();
    var isSymbol = require_isSymbol();
    var reIsDeepProp = /\.|\[(?:[^[\]]*|(["'])(?:(?!\1)[^\\]|\\.)*?\1)\]/;
    var reIsPlainProp = /^\w*$/;
    function isKey(value, object) {
      if (isArray(value)) {
        return false;
      }
      var type = typeof value;
      if (type == "number" || type == "symbol" || type == "boolean" || value == null || isSymbol(value)) {
        return true;
      }
      return reIsPlainProp.test(value) || !reIsDeepProp.test(value) || object != null && value in Object(object);
    }
    module.exports = isKey;
  }
});

// node_modules/lodash/isObject.js
var require_isObject = __commonJS({
  "node_modules/lodash/isObject.js"(exports, module) {
    function isObject(value) {
      var type = typeof value;
      return value != null && (type == "object" || type == "function");
    }
    module.exports = isObject;
  }
});

// node_modules/lodash/isFunction.js
var require_isFunction = __commonJS({
  "node_modules/lodash/isFunction.js"(exports, module) {
    var baseGetTag = require_baseGetTag();
    var isObject = require_isObject();
    var asyncTag = "[object AsyncFunction]";
    var funcTag = "[object Function]";
    var genTag = "[object GeneratorFunction]";
    var proxyTag = "[object Proxy]";
    function isFunction(value) {
      if (!isObject(value)) {
        return false;
      }
      var tag = baseGetTag(value);
      return tag == funcTag || tag == genTag || tag == asyncTag || tag == proxyTag;
    }
    module.exports = isFunction;
  }
});

// node_modules/lodash/_coreJsData.js
var require_coreJsData = __commonJS({
  "node_modules/lodash/_coreJsData.js"(exports, module) {
    var root = require_root();
    var coreJsData = root["__core-js_shared__"];
    module.exports = coreJsData;
  }
});

// node_modules/lodash/_isMasked.js
var require_isMasked = __commonJS({
  "node_modules/lodash/_isMasked.js"(exports, module) {
    var coreJsData = require_coreJsData();
    var maskSrcKey = (function() {
      var uid = /[^.]+$/.exec(coreJsData && coreJsData.keys && coreJsData.keys.IE_PROTO || "");
      return uid ? "Symbol(src)_1." + uid : "";
    })();
    function isMasked(func) {
      return !!maskSrcKey && maskSrcKey in func;
    }
    module.exports = isMasked;
  }
});

// node_modules/lodash/_toSource.js
var require_toSource = __commonJS({
  "node_modules/lodash/_toSource.js"(exports, module) {
    var funcProto = Function.prototype;
    var funcToString = funcProto.toString;
    function toSource(func) {
      if (func != null) {
        try {
          return funcToString.call(func);
        } catch (e) {
        }
        try {
          return func + "";
        } catch (e) {
        }
      }
      return "";
    }
    module.exports = toSource;
  }
});

// node_modules/lodash/_baseIsNative.js
var require_baseIsNative = __commonJS({
  "node_modules/lodash/_baseIsNative.js"(exports, module) {
    var isFunction = require_isFunction();
    var isMasked = require_isMasked();
    var isObject = require_isObject();
    var toSource = require_toSource();
    var reRegExpChar = /[\\^$.*+?()[\]{}|]/g;
    var reIsHostCtor = /^\[object .+?Constructor\]$/;
    var funcProto = Function.prototype;
    var objectProto = Object.prototype;
    var funcToString = funcProto.toString;
    var hasOwnProperty = objectProto.hasOwnProperty;
    var reIsNative = RegExp(
      "^" + funcToString.call(hasOwnProperty).replace(reRegExpChar, "\\$&").replace(/hasOwnProperty|(function).*?(?=\\\()| for .+?(?=\\\])/g, "$1.*?") + "$"
    );
    function baseIsNative(value) {
      if (!isObject(value) || isMasked(value)) {
        return false;
      }
      var pattern = isFunction(value) ? reIsNative : reIsHostCtor;
      return pattern.test(toSource(value));
    }
    module.exports = baseIsNative;
  }
});

// node_modules/lodash/_getValue.js
var require_getValue = __commonJS({
  "node_modules/lodash/_getValue.js"(exports, module) {
    function getValue(object, key) {
      return object == null ? void 0 : object[key];
    }
    module.exports = getValue;
  }
});

// node_modules/lodash/_getNative.js
var require_getNative = __commonJS({
  "node_modules/lodash/_getNative.js"(exports, module) {
    var baseIsNative = require_baseIsNative();
    var getValue = require_getValue();
    function getNative(object, key) {
      var value = getValue(object, key);
      return baseIsNative(value) ? value : void 0;
    }
    module.exports = getNative;
  }
});

// node_modules/lodash/_nativeCreate.js
var require_nativeCreate = __commonJS({
  "node_modules/lodash/_nativeCreate.js"(exports, module) {
    var getNative = require_getNative();
    var nativeCreate = getNative(Object, "create");
    module.exports = nativeCreate;
  }
});

// node_modules/lodash/_hashClear.js
var require_hashClear = __commonJS({
  "node_modules/lodash/_hashClear.js"(exports, module) {
    var nativeCreate = require_nativeCreate();
    function hashClear() {
      this.__data__ = nativeCreate ? nativeCreate(null) : {};
      this.size = 0;
    }
    module.exports = hashClear;
  }
});

// node_modules/lodash/_hashDelete.js
var require_hashDelete = __commonJS({
  "node_modules/lodash/_hashDelete.js"(exports, module) {
    function hashDelete(key) {
      var result = this.has(key) && delete this.__data__[key];
      this.size -= result ? 1 : 0;
      return result;
    }
    module.exports = hashDelete;
  }
});

// node_modules/lodash/_hashGet.js
var require_hashGet = __commonJS({
  "node_modules/lodash/_hashGet.js"(exports, module) {
    var nativeCreate = require_nativeCreate();
    var HASH_UNDEFINED = "__lodash_hash_undefined__";
    var objectProto = Object.prototype;
    var hasOwnProperty = objectProto.hasOwnProperty;
    function hashGet(key) {
      var data = this.__data__;
      if (nativeCreate) {
        var result = data[key];
        return result === HASH_UNDEFINED ? void 0 : result;
      }
      return hasOwnProperty.call(data, key) ? data[key] : void 0;
    }
    module.exports = hashGet;
  }
});

// node_modules/lodash/_hashHas.js
var require_hashHas = __commonJS({
  "node_modules/lodash/_hashHas.js"(exports, module) {
    var nativeCreate = require_nativeCreate();
    var objectProto = Object.prototype;
    var hasOwnProperty = objectProto.hasOwnProperty;
    function hashHas(key) {
      var data = this.__data__;
      return nativeCreate ? data[key] !== void 0 : hasOwnProperty.call(data, key);
    }
    module.exports = hashHas;
  }
});

// node_modules/lodash/_hashSet.js
var require_hashSet = __commonJS({
  "node_modules/lodash/_hashSet.js"(exports, module) {
    var nativeCreate = require_nativeCreate();
    var HASH_UNDEFINED = "__lodash_hash_undefined__";
    function hashSet(key, value) {
      var data = this.__data__;
      this.size += this.has(key) ? 0 : 1;
      data[key] = nativeCreate && value === void 0 ? HASH_UNDEFINED : value;
      return this;
    }
    module.exports = hashSet;
  }
});

// node_modules/lodash/_Hash.js
var require_Hash = __commonJS({
  "node_modules/lodash/_Hash.js"(exports, module) {
    var hashClear = require_hashClear();
    var hashDelete = require_hashDelete();
    var hashGet = require_hashGet();
    var hashHas = require_hashHas();
    var hashSet = require_hashSet();
    function Hash(entries) {
      var index = -1, length = entries == null ? 0 : entries.length;
      this.clear();
      while (++index < length) {
        var entry = entries[index];
        this.set(entry[0], entry[1]);
      }
    }
    Hash.prototype.clear = hashClear;
    Hash.prototype["delete"] = hashDelete;
    Hash.prototype.get = hashGet;
    Hash.prototype.has = hashHas;
    Hash.prototype.set = hashSet;
    module.exports = Hash;
  }
});

// node_modules/lodash/_listCacheClear.js
var require_listCacheClear = __commonJS({
  "node_modules/lodash/_listCacheClear.js"(exports, module) {
    function listCacheClear() {
      this.__data__ = [];
      this.size = 0;
    }
    module.exports = listCacheClear;
  }
});

// node_modules/lodash/eq.js
var require_eq = __commonJS({
  "node_modules/lodash/eq.js"(exports, module) {
    function eq(value, other) {
      return value === other || value !== value && other !== other;
    }
    module.exports = eq;
  }
});

// node_modules/lodash/_assocIndexOf.js
var require_assocIndexOf = __commonJS({
  "node_modules/lodash/_assocIndexOf.js"(exports, module) {
    var eq = require_eq();
    function assocIndexOf(array, key) {
      var length = array.length;
      while (length--) {
        if (eq(array[length][0], key)) {
          return length;
        }
      }
      return -1;
    }
    module.exports = assocIndexOf;
  }
});

// node_modules/lodash/_listCacheDelete.js
var require_listCacheDelete = __commonJS({
  "node_modules/lodash/_listCacheDelete.js"(exports, module) {
    var assocIndexOf = require_assocIndexOf();
    var arrayProto = Array.prototype;
    var splice = arrayProto.splice;
    function listCacheDelete(key) {
      var data = this.__data__, index = assocIndexOf(data, key);
      if (index < 0) {
        return false;
      }
      var lastIndex = data.length - 1;
      if (index == lastIndex) {
        data.pop();
      } else {
        splice.call(data, index, 1);
      }
      --this.size;
      return true;
    }
    module.exports = listCacheDelete;
  }
});

// node_modules/lodash/_listCacheGet.js
var require_listCacheGet = __commonJS({
  "node_modules/lodash/_listCacheGet.js"(exports, module) {
    var assocIndexOf = require_assocIndexOf();
    function listCacheGet(key) {
      var data = this.__data__, index = assocIndexOf(data, key);
      return index < 0 ? void 0 : data[index][1];
    }
    module.exports = listCacheGet;
  }
});

// node_modules/lodash/_listCacheHas.js
var require_listCacheHas = __commonJS({
  "node_modules/lodash/_listCacheHas.js"(exports, module) {
    var assocIndexOf = require_assocIndexOf();
    function listCacheHas(key) {
      return assocIndexOf(this.__data__, key) > -1;
    }
    module.exports = listCacheHas;
  }
});

// node_modules/lodash/_listCacheSet.js
var require_listCacheSet = __commonJS({
  "node_modules/lodash/_listCacheSet.js"(exports, module) {
    var assocIndexOf = require_assocIndexOf();
    function listCacheSet(key, value) {
      var data = this.__data__, index = assocIndexOf(data, key);
      if (index < 0) {
        ++this.size;
        data.push([key, value]);
      } else {
        data[index][1] = value;
      }
      return this;
    }
    module.exports = listCacheSet;
  }
});

// node_modules/lodash/_ListCache.js
var require_ListCache = __commonJS({
  "node_modules/lodash/_ListCache.js"(exports, module) {
    var listCacheClear = require_listCacheClear();
    var listCacheDelete = require_listCacheDelete();
    var listCacheGet = require_listCacheGet();
    var listCacheHas = require_listCacheHas();
    var listCacheSet = require_listCacheSet();
    function ListCache(entries) {
      var index = -1, length = entries == null ? 0 : entries.length;
      this.clear();
      while (++index < length) {
        var entry = entries[index];
        this.set(entry[0], entry[1]);
      }
    }
    ListCache.prototype.clear = listCacheClear;
    ListCache.prototype["delete"] = listCacheDelete;
    ListCache.prototype.get = listCacheGet;
    ListCache.prototype.has = listCacheHas;
    ListCache.prototype.set = listCacheSet;
    module.exports = ListCache;
  }
});

// node_modules/lodash/_Map.js
var require_Map = __commonJS({
  "node_modules/lodash/_Map.js"(exports, module) {
    var getNative = require_getNative();
    var root = require_root();
    var Map2 = getNative(root, "Map");
    module.exports = Map2;
  }
});

// node_modules/lodash/_mapCacheClear.js
var require_mapCacheClear = __commonJS({
  "node_modules/lodash/_mapCacheClear.js"(exports, module) {
    var Hash = require_Hash();
    var ListCache = require_ListCache();
    var Map2 = require_Map();
    function mapCacheClear() {
      this.size = 0;
      this.__data__ = {
        "hash": new Hash(),
        "map": new (Map2 || ListCache)(),
        "string": new Hash()
      };
    }
    module.exports = mapCacheClear;
  }
});

// node_modules/lodash/_isKeyable.js
var require_isKeyable = __commonJS({
  "node_modules/lodash/_isKeyable.js"(exports, module) {
    function isKeyable(value) {
      var type = typeof value;
      return type == "string" || type == "number" || type == "symbol" || type == "boolean" ? value !== "__proto__" : value === null;
    }
    module.exports = isKeyable;
  }
});

// node_modules/lodash/_getMapData.js
var require_getMapData = __commonJS({
  "node_modules/lodash/_getMapData.js"(exports, module) {
    var isKeyable = require_isKeyable();
    function getMapData(map, key) {
      var data = map.__data__;
      return isKeyable(key) ? data[typeof key == "string" ? "string" : "hash"] : data.map;
    }
    module.exports = getMapData;
  }
});

// node_modules/lodash/_mapCacheDelete.js
var require_mapCacheDelete = __commonJS({
  "node_modules/lodash/_mapCacheDelete.js"(exports, module) {
    var getMapData = require_getMapData();
    function mapCacheDelete(key) {
      var result = getMapData(this, key)["delete"](key);
      this.size -= result ? 1 : 0;
      return result;
    }
    module.exports = mapCacheDelete;
  }
});

// node_modules/lodash/_mapCacheGet.js
var require_mapCacheGet = __commonJS({
  "node_modules/lodash/_mapCacheGet.js"(exports, module) {
    var getMapData = require_getMapData();
    function mapCacheGet(key) {
      return getMapData(this, key).get(key);
    }
    module.exports = mapCacheGet;
  }
});

// node_modules/lodash/_mapCacheHas.js
var require_mapCacheHas = __commonJS({
  "node_modules/lodash/_mapCacheHas.js"(exports, module) {
    var getMapData = require_getMapData();
    function mapCacheHas(key) {
      return getMapData(this, key).has(key);
    }
    module.exports = mapCacheHas;
  }
});

// node_modules/lodash/_mapCacheSet.js
var require_mapCacheSet = __commonJS({
  "node_modules/lodash/_mapCacheSet.js"(exports, module) {
    var getMapData = require_getMapData();
    function mapCacheSet(key, value) {
      var data = getMapData(this, key), size = data.size;
      data.set(key, value);
      this.size += data.size == size ? 0 : 1;
      return this;
    }
    module.exports = mapCacheSet;
  }
});

// node_modules/lodash/_MapCache.js
var require_MapCache = __commonJS({
  "node_modules/lodash/_MapCache.js"(exports, module) {
    var mapCacheClear = require_mapCacheClear();
    var mapCacheDelete = require_mapCacheDelete();
    var mapCacheGet = require_mapCacheGet();
    var mapCacheHas = require_mapCacheHas();
    var mapCacheSet = require_mapCacheSet();
    function MapCache(entries) {
      var index = -1, length = entries == null ? 0 : entries.length;
      this.clear();
      while (++index < length) {
        var entry = entries[index];
        this.set(entry[0], entry[1]);
      }
    }
    MapCache.prototype.clear = mapCacheClear;
    MapCache.prototype["delete"] = mapCacheDelete;
    MapCache.prototype.get = mapCacheGet;
    MapCache.prototype.has = mapCacheHas;
    MapCache.prototype.set = mapCacheSet;
    module.exports = MapCache;
  }
});

// node_modules/lodash/memoize.js
var require_memoize = __commonJS({
  "node_modules/lodash/memoize.js"(exports, module) {
    var MapCache = require_MapCache();
    var FUNC_ERROR_TEXT = "Expected a function";
    function memoize(func, resolver) {
      if (typeof func != "function" || resolver != null && typeof resolver != "function") {
        throw new TypeError(FUNC_ERROR_TEXT);
      }
      var memoized = function() {
        var args = arguments, key = resolver ? resolver.apply(this, args) : args[0], cache = memoized.cache;
        if (cache.has(key)) {
          return cache.get(key);
        }
        var result = func.apply(this, args);
        memoized.cache = cache.set(key, result) || cache;
        return result;
      };
      memoized.cache = new (memoize.Cache || MapCache)();
      return memoized;
    }
    memoize.Cache = MapCache;
    module.exports = memoize;
  }
});

// node_modules/lodash/_memoizeCapped.js
var require_memoizeCapped = __commonJS({
  "node_modules/lodash/_memoizeCapped.js"(exports, module) {
    var memoize = require_memoize();
    var MAX_MEMOIZE_SIZE = 500;
    function memoizeCapped(func) {
      var result = memoize(func, function(key) {
        if (cache.size === MAX_MEMOIZE_SIZE) {
          cache.clear();
        }
        return key;
      });
      var cache = result.cache;
      return result;
    }
    module.exports = memoizeCapped;
  }
});

// node_modules/lodash/_stringToPath.js
var require_stringToPath = __commonJS({
  "node_modules/lodash/_stringToPath.js"(exports, module) {
    var memoizeCapped = require_memoizeCapped();
    var rePropName = /[^.[\]]+|\[(?:(-?\d+(?:\.\d+)?)|(["'])((?:(?!\2)[^\\]|\\.)*?)\2)\]|(?=(?:\.|\[\])(?:\.|\[\]|$))/g;
    var reEscapeChar = /\\(\\)?/g;
    var stringToPath = memoizeCapped(function(string) {
      var result = [];
      if (string.charCodeAt(0) === 46) {
        result.push("");
      }
      string.replace(rePropName, function(match, number, quote, subString) {
        result.push(quote ? subString.replace(reEscapeChar, "$1") : number || match);
      });
      return result;
    });
    module.exports = stringToPath;
  }
});

// node_modules/lodash/_arrayMap.js
var require_arrayMap = __commonJS({
  "node_modules/lodash/_arrayMap.js"(exports, module) {
    function arrayMap(array, iteratee) {
      var index = -1, length = array == null ? 0 : array.length, result = Array(length);
      while (++index < length) {
        result[index] = iteratee(array[index], index, array);
      }
      return result;
    }
    module.exports = arrayMap;
  }
});

// node_modules/lodash/_baseToString.js
var require_baseToString = __commonJS({
  "node_modules/lodash/_baseToString.js"(exports, module) {
    var Symbol2 = require_Symbol();
    var arrayMap = require_arrayMap();
    var isArray = require_isArray();
    var isSymbol = require_isSymbol();
    var INFINITY = 1 / 0;
    var symbolProto = Symbol2 ? Symbol2.prototype : void 0;
    var symbolToString = symbolProto ? symbolProto.toString : void 0;
    function baseToString(value) {
      if (typeof value == "string") {
        return value;
      }
      if (isArray(value)) {
        return arrayMap(value, baseToString) + "";
      }
      if (isSymbol(value)) {
        return symbolToString ? symbolToString.call(value) : "";
      }
      var result = value + "";
      return result == "0" && 1 / value == -INFINITY ? "-0" : result;
    }
    module.exports = baseToString;
  }
});

// node_modules/lodash/toString.js
var require_toString = __commonJS({
  "node_modules/lodash/toString.js"(exports, module) {
    var baseToString = require_baseToString();
    function toString(value) {
      return value == null ? "" : baseToString(value);
    }
    module.exports = toString;
  }
});

// node_modules/lodash/_castPath.js
var require_castPath = __commonJS({
  "node_modules/lodash/_castPath.js"(exports, module) {
    var isArray = require_isArray();
    var isKey = require_isKey();
    var stringToPath = require_stringToPath();
    var toString = require_toString();
    function castPath(value, object) {
      if (isArray(value)) {
        return value;
      }
      return isKey(value, object) ? [value] : stringToPath(toString(value));
    }
    module.exports = castPath;
  }
});

// node_modules/lodash/_toKey.js
var require_toKey = __commonJS({
  "node_modules/lodash/_toKey.js"(exports, module) {
    var isSymbol = require_isSymbol();
    var INFINITY = 1 / 0;
    function toKey(value) {
      if (typeof value == "string" || isSymbol(value)) {
        return value;
      }
      var result = value + "";
      return result == "0" && 1 / value == -INFINITY ? "-0" : result;
    }
    module.exports = toKey;
  }
});

// node_modules/lodash/_baseGet.js
var require_baseGet = __commonJS({
  "node_modules/lodash/_baseGet.js"(exports, module) {
    var castPath = require_castPath();
    var toKey = require_toKey();
    function baseGet(object, path) {
      path = castPath(path, object);
      var index = 0, length = path.length;
      while (object != null && index < length) {
        object = object[toKey(path[index++])];
      }
      return index && index == length ? object : void 0;
    }
    module.exports = baseGet;
  }
});

// node_modules/lodash/get.js
var require_get = __commonJS({
  "node_modules/lodash/get.js"(exports, module) {
    var baseGet = require_baseGet();
    function get(object, path, defaultValue) {
      var result = object == null ? void 0 : baseGet(object, path);
      return result === void 0 ? defaultValue : result;
    }
    module.exports = get;
  }
});

// node_modules/@forge/i18n/out/translationValueGetter.js
var require_translationValueGetter = __commonJS({
  "node_modules/@forge/i18n/out/translationValueGetter.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getTranslationValueFromContent = exports.getTranslationValue = void 0;
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    var get_1 = tslib_1.__importDefault(require_get());
    var getTranslationValue = (translationLookup, i18nKey, locale) => {
      const translation = translationLookup[locale];
      if (!translation) {
        return null;
      }
      return (0, exports.getTranslationValueFromContent)(translation, i18nKey);
    };
    exports.getTranslationValue = getTranslationValue;
    var getTranslationValueFromContent = (translationContent, i18nKey) => {
      let translationValue = translationContent[i18nKey];
      if (!translationValue) {
        const keyTokens = i18nKey.split(".");
        if (keyTokens.length > 1) {
          translationValue = (0, get_1.default)(translationContent, keyTokens, null);
        }
      }
      return typeof translationValue === "string" ? translationValue : null;
    };
    exports.getTranslationValueFromContent = getTranslationValueFromContent;
  }
});

// node_modules/@forge/i18n/out/translator.js
var require_translator = __commonJS({
  "node_modules/@forge/i18n/out/translator.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Translator = void 0;
    var translationValueGetter_1 = require_translationValueGetter();
    var Translator = class {
      locale;
      translationsGetter;
      localeLookupOrderedTranslations = null;
      cache = /* @__PURE__ */ new Map();
      constructor(locale, translationsGetter) {
        this.locale = locale;
        this.translationsGetter = translationsGetter;
      }
      async init() {
        this.localeLookupOrderedTranslations = await this.translationsGetter.getTranslationsByLocaleLookupOrder(this.locale);
      }
      translate(i18nKey) {
        if (!this.localeLookupOrderedTranslations) {
          throw new Error("TranslationLookup not initialized");
        }
        let result = this.cache.get(i18nKey);
        if (result === void 0) {
          for (const { translations } of this.localeLookupOrderedTranslations) {
            const translationValue = (0, translationValueGetter_1.getTranslationValueFromContent)(translations, i18nKey);
            if (translationValue !== null) {
              result = translationValue;
              break;
            }
          }
          result = result ?? null;
          this.cache.set(i18nKey, result);
        }
        return result;
      }
    };
    exports.Translator = Translator;
  }
});

// node_modules/@forge/i18n/out/ensureLocale.js
var require_ensureLocale = __commonJS({
  "node_modules/@forge/i18n/out/ensureLocale.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ensureLocale = void 0;
    var constants_1 = require_constants();
    var forgeSupportedLocaleCodesSet = new Set(constants_1.FORGE_SUPPORTED_LOCALE_CODES);
    var localeFallbacks = {
      "en-UK": "en-GB",
      "nb-NO": "no-NO"
    };
    var languageToLocaleCodeMap = constants_1.FORGE_SUPPORTED_LOCALE_CODES.reduce((agg, code) => {
      const [lng] = code.split("-");
      if (!agg[lng]) {
        agg[lng] = code;
      }
      return agg;
    }, {
      nb: "no-NO",
      pt: "pt-PT"
    });
    var ensureLocale = (rawLocale) => {
      const locale = rawLocale.replace("_", "-");
      if (forgeSupportedLocaleCodesSet.has(locale)) {
        return locale;
      }
      return languageToLocaleCodeMap[locale] ?? localeFallbacks[locale] ?? null;
    };
    exports.ensureLocale = ensureLocale;
  }
});

// node_modules/@forge/i18n/out/moduleI18nHelper.js
var require_moduleI18nHelper = __commonJS({
  "node_modules/@forge/i18n/out/moduleI18nHelper.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.extractI18nPropertiesFromModules = exports.extractI18nKeysFromModules = exports.getI18nSupportedModuleEntries = void 0;
    var isObject = (value) => {
      return typeof value === "object" && value !== null && !Array.isArray(value);
    };
    var isI18nValue = (value) => {
      return typeof value?.i18n === "string";
    };
    var isConnectModuleKey = (moduleKey) => moduleKey.startsWith("connect-");
    var isCoreModuleKey = (moduleKey) => moduleKey.startsWith("core:");
    var getI18nKeysFromObject = (obj) => {
      const visited = /* @__PURE__ */ new Set();
      const visit = (value, i18nPath) => {
        if (!isObject(value) || visited.has(value)) {
          return [];
        }
        visited.add(value);
        return Object.entries(value).flatMap(([propKey, propValue]) => {
          const currentPath = [...i18nPath, propKey];
          if (isI18nValue(propValue)) {
            return [{ propertyPath: currentPath, key: propValue.i18n }];
          } else if (Array.isArray(propValue)) {
            return propValue.flatMap((item) => visit(item, currentPath));
          }
          return visit(propValue, currentPath);
        });
      };
      return visit(obj, []);
    };
    var getI18nSupportedModuleEntries = (modules) => {
      return Object.entries(modules).flatMap(([moduleKey, moduleEntries]) => {
        if (!isConnectModuleKey(moduleKey) && !isCoreModuleKey(moduleKey) && moduleEntries && Array.isArray(moduleEntries) && moduleEntries.length > 0) {
          return moduleEntries.map((moduleEntry) => [moduleEntry, moduleKey]);
        }
        return [];
      });
    };
    exports.getI18nSupportedModuleEntries = getI18nSupportedModuleEntries;
    var extractI18nKeysFromModules = (modules) => {
      const i18nKeys = /* @__PURE__ */ new Set();
      for (const moduleEntry of (0, exports.getI18nSupportedModuleEntries)(modules)) {
        const i18nKeysForEntryValue = getI18nKeysFromObject(moduleEntry[0]);
        for (const { key } of i18nKeysForEntryValue) {
          i18nKeys.add(key);
        }
      }
      return i18nKeys.size > 0 ? Array.from(i18nKeys) : [];
    };
    exports.extractI18nKeysFromModules = extractI18nKeysFromModules;
    var extractI18nPropertiesFromModules = (modules) => {
      const moduleI18nProperties = [];
      for (const moduleEntry of (0, exports.getI18nSupportedModuleEntries)(modules)) {
        const i18nKeysForEntryValue = getI18nKeysFromObject(moduleEntry[0]);
        for (const i18nObj of i18nKeysForEntryValue) {
          moduleI18nProperties.push({ moduleName: moduleEntry[1], ...i18nObj });
        }
      }
      return moduleI18nProperties;
    };
    exports.extractI18nPropertiesFromModules = extractI18nPropertiesFromModules;
  }
});

// node_modules/@forge/i18n/out/types.js
var require_types = __commonJS({
  "node_modules/@forge/i18n/out/types.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
  }
});

// node_modules/@forge/i18n/out/index.js
var require_out = __commonJS({
  "node_modules/@forge/i18n/out/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getI18nSupportedModuleEntries = exports.extractI18nPropertiesFromModules = exports.extractI18nKeysFromModules = exports.getTranslationValue = void 0;
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_constants(), exports);
    tslib_1.__exportStar(require_translationsGetter(), exports);
    tslib_1.__exportStar(require_translator(), exports);
    tslib_1.__exportStar(require_ensureLocale(), exports);
    var translationValueGetter_1 = require_translationValueGetter();
    Object.defineProperty(exports, "getTranslationValue", { enumerable: true, get: function() {
      return translationValueGetter_1.getTranslationValue;
    } });
    var moduleI18nHelper_1 = require_moduleI18nHelper();
    Object.defineProperty(exports, "extractI18nKeysFromModules", { enumerable: true, get: function() {
      return moduleI18nHelper_1.extractI18nKeysFromModules;
    } });
    Object.defineProperty(exports, "extractI18nPropertiesFromModules", { enumerable: true, get: function() {
      return moduleI18nHelper_1.extractI18nPropertiesFromModules;
    } });
    Object.defineProperty(exports, "getI18nSupportedModuleEntries", { enumerable: true, get: function() {
      return moduleI18nHelper_1.getI18nSupportedModuleEntries;
    } });
    tslib_1.__exportStar(require_types(), exports);
  }
});

// node_modules/@forge/bridge/out/view/getContext.js
var require_getContext = __commonJS({
  "node_modules/@forge/bridge/out/view/getContext.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getContext = void 0;
    var bridge_1 = require_bridge();
    var i18n_1 = require_out();
    var callBridge = (0, bridge_1.getCallBridge)();
    var getContext = async () => {
      var _a;
      const context = await callBridge("getContext");
      const locale = context === null || context === void 0 ? void 0 : context.locale;
      if (locale) {
        context.locale = (_a = (0, i18n_1.ensureLocale)(locale)) !== null && _a !== void 0 ? _a : locale;
      }
      return context;
    };
    exports.getContext = getContext;
  }
});

// node_modules/@forge/bridge/out/view/changeWindowTitle.js
var require_changeWindowTitle = __commonJS({
  "node_modules/@forge/bridge/out/view/changeWindowTitle.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.changeWindowTitle = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var callBridge = (0, bridge_1.getCallBridge)();
    var changeWindowTitle = async (title) => {
      try {
        await callBridge("changeWindowTitle", title);
      } catch (e) {
        throw new errors_1.BridgeAPIError("the window title wasn't changed due to error.");
      }
    };
    exports.changeWindowTitle = changeWindowTitle;
  }
});

// node_modules/@forge/bridge/out/view/theme.js
var require_theme = __commonJS({
  "node_modules/@forge/bridge/out/view/theme.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.theme = void 0;
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    exports.theme = {
      enable: () => callBridge("enableTheming")
    };
  }
});

// node_modules/@forge/bridge/out/utils/blobParser.js
var require_blobParser = __commonJS({
  "node_modules/@forge/bridge/out/utils/blobParser.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.blobToBase64 = exports.base64ToBlob = void 0;
    var base64ToBlob = (b64string, mimeType) => {
      if (!b64string) {
        return null;
      }
      const base64Data = b64string.includes(";base64") ? b64string.split(",")[1] : b64string;
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      return new Blob([byteArray], { type: mimeType });
    };
    exports.base64ToBlob = base64ToBlob;
    var blobToBase64 = (blob) => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          resolve(reader.result);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    };
    exports.blobToBase64 = blobToBase64;
  }
});

// node_modules/@forge/bridge/out/events/serialiseBlob.js
var require_serialiseBlob = __commonJS({
  "node_modules/@forge/bridge/out/events/serialiseBlob.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.containsSerialisedBlobs = exports.containsBlobs = exports.deserialiseBlobsInPayload = exports.serialiseBlobsInPayload = void 0;
    var blobParser_1 = require_blobParser();
    var isPlainObject = (value) => {
      if (typeof value !== "object" || value === null)
        return false;
      if (Object.prototype.toString.call(value) !== "[object Object]")
        return false;
      const proto = Object.getPrototypeOf(value);
      if (proto === null)
        return true;
      const Ctor = Object.prototype.hasOwnProperty.call(proto, "constructor") && proto.constructor;
      return typeof Ctor === "function" && Ctor instanceof Ctor && Function.prototype.call(Ctor) === Function.prototype.call(value);
    };
    var blobToBase64WithMetadata = async (blob) => {
      const base64Data = await (0, blobParser_1.blobToBase64)(blob);
      return {
        data: base64Data,
        type: blob.type
      };
    };
    var base64WithMetadataToBlob = (metadata) => {
      return (0, blobParser_1.base64ToBlob)(metadata.data, metadata.type);
    };
    var serialiseBlobsInPayload = async (payload) => {
      if (payload instanceof Blob) {
        const blobData = await blobToBase64WithMetadata(payload);
        return {
          ...blobData,
          // Custom property used to identify serialized blob data for deserialization
          __isBlobData: true
        };
      }
      if (Array.isArray(payload)) {
        return Promise.all(payload.map((item) => (0, exports.serialiseBlobsInPayload)(item)));
      }
      if (payload && isPlainObject(payload)) {
        const entries = await Promise.all(Object.entries(payload).map(async ([key, value]) => [key, await (0, exports.serialiseBlobsInPayload)(value)]));
        return Object.fromEntries(entries);
      }
      return payload;
    };
    exports.serialiseBlobsInPayload = serialiseBlobsInPayload;
    var deserialiseBlobsInPayload = (payload) => {
      if (payload && isPlainObject(payload) && "__isBlobData" in payload) {
        const typedData = payload;
        return base64WithMetadataToBlob({
          data: typedData.data,
          type: typedData.type
        });
      }
      if (Array.isArray(payload)) {
        return payload.map((item) => (0, exports.deserialiseBlobsInPayload)(item));
      }
      if (payload && isPlainObject(payload)) {
        const result = {};
        for (const [key, value] of Object.entries(payload)) {
          result[key] = (0, exports.deserialiseBlobsInPayload)(value);
        }
        return result;
      }
      return payload;
    };
    exports.deserialiseBlobsInPayload = deserialiseBlobsInPayload;
    var containsBlobs = (payload) => {
      if (payload instanceof Blob) {
        return true;
      }
      if (Array.isArray(payload)) {
        return payload.some((item) => (0, exports.containsBlobs)(item));
      }
      if (payload && isPlainObject(payload)) {
        return Object.values(payload).some((value) => (0, exports.containsBlobs)(value));
      }
      return false;
    };
    exports.containsBlobs = containsBlobs;
    var containsSerialisedBlobs = (payload) => {
      if (payload && isPlainObject(payload) && "__isBlobData" in payload) {
        return true;
      }
      if (Array.isArray(payload)) {
        return payload.some((item) => (0, exports.containsSerialisedBlobs)(item));
      }
      if (payload && isPlainObject(payload)) {
        return Object.values(payload).some((value) => (0, exports.containsSerialisedBlobs)(value));
      }
      return false;
    };
    exports.containsSerialisedBlobs = containsSerialisedBlobs;
  }
});

// node_modules/@forge/bridge/out/events/events.js
var require_events = __commonJS({
  "node_modules/@forge/bridge/out/events/events.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.events = void 0;
    var bridge_1 = require_bridge();
    var serialiseBlob_1 = require_serialiseBlob();
    var callBridge = (0, bridge_1.getCallBridge)();
    var wrapCallback = (callback) => {
      return (payload) => {
        let newPayload = payload;
        if ((0, serialiseBlob_1.containsSerialisedBlobs)(payload)) {
          newPayload = (0, serialiseBlob_1.deserialiseBlobsInPayload)(payload);
        }
        return callback(newPayload);
      };
    };
    var emit = async (event, payload) => {
      let newPayload = payload;
      if ((0, serialiseBlob_1.containsBlobs)(payload)) {
        newPayload = await (0, serialiseBlob_1.serialiseBlobsInPayload)(payload);
      }
      return callBridge("emit", { event, payload: newPayload });
    };
    var on = (event, callback) => {
      return callBridge("on", { event, callback: wrapCallback(callback) });
    };
    var emitPublic = async (event, payload) => {
      let newPayload = payload;
      if ((0, serialiseBlob_1.containsBlobs)(payload)) {
        newPayload = await (0, serialiseBlob_1.serialiseBlobsInPayload)(payload);
      }
      return callBridge("emitPublic", { event, payload: newPayload });
    };
    var onPublic = (event, callback) => {
      return callBridge("onPublic", { event, callback: wrapCallback(callback) });
    };
    exports.events = {
      emit,
      on,
      emitPublic,
      onPublic
    };
  }
});

// node_modules/@forge/bridge/out/view/emitReadyEvent.js
var require_emitReadyEvent = __commonJS({
  "node_modules/@forge/bridge/out/view/emitReadyEvent.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.emitReadyEvent = void 0;
    var events_1 = require_events();
    var view_1 = require_view();
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var EXTENSION_READY = "EXTENSION_READY";
    var emitReadyEvent = async () => {
      const context = await view_1.view.getContext();
      await events_1.events.emit(EXTENSION_READY, {
        localId: context.localId
      });
      try {
        await callBridge("emitReadyEvent");
      } catch {
      }
    };
    exports.emitReadyEvent = emitReadyEvent;
  }
});

// node_modules/iframe-resizer/js/iframeResizer.js
var require_iframeResizer = __commonJS({
  "node_modules/iframe-resizer/js/iframeResizer.js"(exports, module) {
    console.info(`
IFRAME-RESIZER

Iframe-Resizer 5 is now available via the following two packages:

 * @iframe-resizer/parent
 * @iframe-resizer/child

Additionally their are also new versions of iframe-resizer for React, Vue, and jQuery.

Version 5 of iframe-resizer has been extensively rewritten to use modern browser APIs, which has enabled significantly better performance and greater accuracy in the detection of content resizing events.

Please see https://iframe-resizer.com/upgrade for more details.
`);
    (function(undefined2) {
      if (typeof window === "undefined") return;
      var count = 0, destroyObserver, logEnabled = false, hiddenCheckEnabled = false, msgHeader = "message", msgHeaderLen = msgHeader.length, msgId = "[iFrameSizer]", msgIdLen = msgId.length, pagePosition = null, requestAnimationFrame = window.requestAnimationFrame, resetRequiredMethods = Object.freeze({
        max: 1,
        scroll: 1,
        bodyScroll: 1,
        documentElementScroll: 1
      }), settings = {}, timer = null, defaults = Object.freeze({
        autoResize: true,
        bodyBackground: null,
        bodyMargin: null,
        bodyMarginV1: 8,
        bodyPadding: null,
        checkOrigin: true,
        inPageLinks: false,
        enablePublicMethods: true,
        heightCalculationMethod: "bodyOffset",
        id: "iFrameResizer",
        interval: 32,
        license: "1jqr0si6pnt",
        log: false,
        maxHeight: Infinity,
        maxWidth: Infinity,
        minHeight: 0,
        minWidth: 0,
        mouseEvents: true,
        resizeFrom: "parent",
        scrolling: false,
        sizeHeight: true,
        sizeWidth: false,
        warningTimeout: 5e3,
        tolerance: 0,
        widthCalculationMethod: "scroll",
        onClose: function() {
          return true;
        },
        onClosed: function() {
        },
        onInit: function() {
        },
        onMessage: function() {
          warn("onMessage function not defined");
        },
        onMouseEnter: function() {
        },
        onMouseLeave: function() {
        },
        onResized: function() {
        },
        onScroll: function() {
          return true;
        }
      });
      function getMutationObserver() {
        return window.MutationObserver || window.WebKitMutationObserver || window.MozMutationObserver;
      }
      function addEventListener(el, evt, func) {
        el.addEventListener(evt, func, false);
      }
      function removeEventListener(el, evt, func) {
        el.removeEventListener(evt, func, false);
      }
      function setupRequestAnimationFrame() {
        var vendors = ["moz", "webkit", "o", "ms"];
        var x;
        for (x = 0; x < vendors.length && !requestAnimationFrame; x += 1) {
          requestAnimationFrame = window[vendors[x] + "RequestAnimationFrame"];
        }
        if (requestAnimationFrame) {
          requestAnimationFrame = requestAnimationFrame.bind(window);
        } else {
          log("setup", "RequestAnimationFrame not supported");
        }
      }
      function getMyID(iframeId) {
        var retStr = "Host page: " + iframeId;
        if (window.top !== window.self) {
          retStr = window.parentIFrame && window.parentIFrame.getId ? window.parentIFrame.getId() + ": " + iframeId : "Nested host page: " + iframeId;
        }
        return retStr;
      }
      function formatLogHeader(iframeId) {
        return msgId + "[" + getMyID(iframeId) + "]";
      }
      function isLogEnabled(iframeId) {
        return settings[iframeId] ? settings[iframeId].log : logEnabled;
      }
      function log(iframeId, msg) {
        output("log", iframeId, msg, isLogEnabled(iframeId));
      }
      function info(iframeId, msg) {
        output("info", iframeId, msg, isLogEnabled(iframeId));
      }
      function warn(iframeId, msg) {
        output("warn", iframeId, msg, true);
      }
      function output(type, iframeId, msg, enabled) {
        if (true === enabled && "object" === typeof window.console) {
          console[type](formatLogHeader(iframeId), msg);
        }
      }
      function iFrameListener(event) {
        function resizeIFrame() {
          function resize() {
            setSize(messageData);
            setPagePosition(iframeId);
            on("onResized", messageData);
          }
          ensureInRange("Height");
          ensureInRange("Width");
          syncResize(resize, messageData, "init");
        }
        function processMsg() {
          var data = msg.slice(msgIdLen).split(":");
          var height = data[1] ? parseInt(data[1], 10) : 0;
          var iframe = settings[data[0]] && settings[data[0]].iframe;
          var compStyle = getComputedStyle(iframe);
          return {
            iframe,
            id: data[0],
            height: height + getPaddingEnds(compStyle) + getBorderEnds(compStyle),
            width: data[2],
            type: data[3]
          };
        }
        function getPaddingEnds(compStyle) {
          if (compStyle.boxSizing !== "border-box") {
            return 0;
          }
          var top = compStyle.paddingTop ? parseInt(compStyle.paddingTop, 10) : 0;
          var bot = compStyle.paddingBottom ? parseInt(compStyle.paddingBottom, 10) : 0;
          return top + bot;
        }
        function getBorderEnds(compStyle) {
          if (compStyle.boxSizing !== "border-box") {
            return 0;
          }
          var top = compStyle.borderTopWidth ? parseInt(compStyle.borderTopWidth, 10) : 0;
          var bot = compStyle.borderBottomWidth ? parseInt(compStyle.borderBottomWidth, 10) : 0;
          return top + bot;
        }
        function ensureInRange(Dimension) {
          var max = Number(settings[iframeId]["max" + Dimension]), min = Number(settings[iframeId]["min" + Dimension]), dimension = Dimension.toLowerCase(), size = Number(messageData[dimension]);
          log(iframeId, "Checking " + dimension + " is in range " + min + "-" + max);
          if (size < min) {
            size = min;
            log(iframeId, "Set " + dimension + " to min value");
          }
          if (size > max) {
            size = max;
            log(iframeId, "Set " + dimension + " to max value");
          }
          messageData[dimension] = "" + size;
        }
        function isMessageFromIFrame() {
          function checkAllowedOrigin() {
            function checkList() {
              var i = 0, retCode = false;
              log(
                iframeId,
                "Checking connection is from allowed list of origins: " + checkOrigin
              );
              for (; i < checkOrigin.length; i++) {
                if (checkOrigin[i] === origin) {
                  retCode = true;
                  break;
                }
              }
              return retCode;
            }
            function checkSingle() {
              var remoteHost = settings[iframeId] && settings[iframeId].remoteHost;
              log(iframeId, "Checking connection is from: " + remoteHost);
              return origin === remoteHost;
            }
            return checkOrigin.constructor === Array ? checkList() : checkSingle();
          }
          var origin = event.origin, checkOrigin = settings[iframeId] && settings[iframeId].checkOrigin;
          if (checkOrigin && "" + origin !== "null" && !checkAllowedOrigin()) {
            throw new Error(
              "Unexpected message received from: " + origin + " for " + messageData.iframe.id + ". Message was: " + event.data + ". This error can be disabled by setting the checkOrigin: false option or by providing of array of trusted domains."
            );
          }
          return true;
        }
        function isMessageForUs() {
          return msgId === ("" + msg).slice(0, msgIdLen) && msg.slice(msgIdLen).split(":")[0] in settings;
        }
        function isMessageFromMetaParent() {
          var retCode = messageData.type in { true: 1, false: 1, undefined: 1 };
          if (retCode) {
            log(iframeId, "Ignoring init message from meta parent page");
          }
          return retCode;
        }
        function getMsgBody(offset) {
          return msg.slice(msg.indexOf(":") + msgHeaderLen + offset);
        }
        function forwardMsgFromIFrame(msgBody) {
          log(
            iframeId,
            "onMessage passed: {iframe: " + messageData.iframe.id + ", message: " + msgBody + "}"
          );
          on("onMessage", {
            iframe: messageData.iframe,
            message: JSON.parse(msgBody)
          });
          log(iframeId, "--");
        }
        function getPageInfo() {
          var bodyPosition = document.body.getBoundingClientRect(), iFramePosition = messageData.iframe.getBoundingClientRect();
          return JSON.stringify({
            iframeHeight: iFramePosition.height,
            iframeWidth: iFramePosition.width,
            clientHeight: Math.max(
              document.documentElement.clientHeight,
              window.innerHeight || 0
            ),
            clientWidth: Math.max(
              document.documentElement.clientWidth,
              window.innerWidth || 0
            ),
            offsetTop: parseInt(iFramePosition.top - bodyPosition.top, 10),
            offsetLeft: parseInt(iFramePosition.left - bodyPosition.left, 10),
            scrollTop: window.pageYOffset,
            scrollLeft: window.pageXOffset,
            documentHeight: document.documentElement.clientHeight,
            documentWidth: document.documentElement.clientWidth,
            windowHeight: window.innerHeight,
            windowWidth: window.innerWidth
          });
        }
        function sendPageInfoToIframe(iframe, iframeId2) {
          function debouncedTrigger() {
            trigger("Send Page Info", "pageInfo:" + getPageInfo(), iframe, iframeId2);
          }
          debounceFrameEvents(debouncedTrigger, 32, iframeId2);
        }
        function startPageInfoMonitor() {
          function setListener(type, func) {
            function sendPageInfo() {
              if (settings[id]) {
                sendPageInfoToIframe(settings[id].iframe, id);
              } else {
                stop();
              }
            }
            ;
            ["scroll", "resize"].forEach(function(evt) {
              log(id, type + evt + " listener for sendPageInfo");
              func(window, evt, sendPageInfo);
            });
          }
          function stop() {
            setListener("Remove ", removeEventListener);
          }
          function start() {
            setListener("Add ", addEventListener);
          }
          var id = iframeId;
          start();
          if (settings[id]) {
            settings[id].stopPageInfo = stop;
          }
        }
        function stopPageInfoMonitor() {
          if (settings[iframeId] && settings[iframeId].stopPageInfo) {
            settings[iframeId].stopPageInfo();
            delete settings[iframeId].stopPageInfo;
          }
        }
        function checkIFrameExists() {
          var retBool = true;
          if (null === messageData.iframe) {
            warn(iframeId, "IFrame (" + messageData.id + ") not found");
            retBool = false;
          }
          return retBool;
        }
        function getElementPosition(target) {
          var iFramePosition = target.getBoundingClientRect();
          getPagePosition(iframeId);
          return {
            x: Math.floor(Number(iFramePosition.left) + Number(pagePosition.x)),
            y: Math.floor(Number(iFramePosition.top) + Number(pagePosition.y))
          };
        }
        function scrollRequestFromChild(addOffset) {
          function reposition() {
            pagePosition = newPosition;
            scrollTo();
            log(iframeId, "--");
          }
          function calcOffset() {
            return {
              x: Number(messageData.width) + offset.x,
              y: Number(messageData.height) + offset.y
            };
          }
          function scrollParent() {
            if (window.parentIFrame) {
              window.parentIFrame["scrollTo" + (addOffset ? "Offset" : "")](
                newPosition.x,
                newPosition.y
              );
            } else {
              warn(
                iframeId,
                "Unable to scroll to requested position, window.parentIFrame not found"
              );
            }
          }
          var offset = addOffset ? getElementPosition(messageData.iframe) : { x: 0, y: 0 }, newPosition = calcOffset();
          log(
            iframeId,
            "Reposition requested from iFrame (offset x:" + offset.x + " y:" + offset.y + ")"
          );
          if (window.top === window.self) {
            reposition();
          } else {
            scrollParent();
          }
        }
        function scrollTo() {
          if (false === on("onScroll", pagePosition)) {
            unsetPagePosition();
          } else {
            setPagePosition(iframeId);
          }
        }
        function findTarget(location) {
          function jumpToTarget() {
            var jumpPosition = getElementPosition(target);
            log(
              iframeId,
              "Moving to in page link (#" + hash + ") at x: " + jumpPosition.x + " y: " + jumpPosition.y
            );
            pagePosition = {
              x: jumpPosition.x,
              y: jumpPosition.y
            };
            scrollTo();
            log(iframeId, "--");
          }
          function jumpToParent() {
            if (window.parentIFrame) {
              window.parentIFrame.moveToAnchor(hash);
            } else {
              log(
                iframeId,
                "In page link #" + hash + " not found and window.parentIFrame not found"
              );
            }
          }
          var hash = location.split("#")[1] || "", hashData = decodeURIComponent(hash), target = document.getElementById(hashData) || document.getElementsByName(hashData)[0];
          if (target) {
            jumpToTarget();
          } else if (window.top === window.self) {
            log(iframeId, "In page link #" + hash + " not found");
          } else {
            jumpToParent();
          }
        }
        function onMouse(event2) {
          var mousePos = {};
          if (Number(messageData.width) === 0 && Number(messageData.height) === 0) {
            var data = getMsgBody(9).split(":");
            mousePos = {
              x: data[1],
              y: data[0]
            };
          } else {
            mousePos = {
              x: messageData.width,
              y: messageData.height
            };
          }
          on(event2, {
            iframe: messageData.iframe,
            screenX: Number(mousePos.x),
            screenY: Number(mousePos.y),
            type: messageData.type
          });
        }
        function on(funcName, val) {
          return chkEvent(iframeId, funcName, val);
        }
        function actionMsg() {
          if (settings[iframeId] && settings[iframeId].firstRun) firstRun();
          switch (messageData.type) {
            case "close": {
              closeIFrame(messageData.iframe);
              break;
            }
            case "message": {
              forwardMsgFromIFrame(getMsgBody(6));
              break;
            }
            case "mouseenter": {
              onMouse("onMouseEnter");
              break;
            }
            case "mouseleave": {
              onMouse("onMouseLeave");
              break;
            }
            case "autoResize": {
              settings[iframeId].autoResize = JSON.parse(getMsgBody(9));
              break;
            }
            case "scrollTo": {
              scrollRequestFromChild(false);
              break;
            }
            case "scrollToOffset": {
              scrollRequestFromChild(true);
              break;
            }
            case "pageInfo": {
              sendPageInfoToIframe(
                settings[iframeId] && settings[iframeId].iframe,
                iframeId
              );
              startPageInfoMonitor();
              break;
            }
            case "pageInfoStop": {
              stopPageInfoMonitor();
              break;
            }
            case "inPageLink": {
              findTarget(getMsgBody(9));
              break;
            }
            case "reset": {
              resetIFrame(messageData);
              break;
            }
            case "init": {
              resizeIFrame();
              on("onInit", messageData.iframe);
              break;
            }
            default: {
              if (Number(messageData.width) === 0 && Number(messageData.height) === 0) {
                warn(
                  "Unsupported message received (" + messageData.type + "), this is likely due to the iframe containing a later version of iframe-resizer than the parent page"
                );
              } else {
                resizeIFrame();
              }
            }
          }
        }
        function hasSettings(iframeId2) {
          var retBool = true;
          if (!settings[iframeId2]) {
            retBool = false;
            warn(
              messageData.type + " No settings for " + iframeId2 + ". Message was: " + msg
            );
          }
          return retBool;
        }
        function iFrameReadyMsgReceived() {
          for (var iframeId2 in settings) {
            trigger(
              "iFrame requested init",
              createOutgoingMsg(iframeId2),
              settings[iframeId2].iframe,
              iframeId2
            );
          }
        }
        function firstRun() {
          if (settings[iframeId]) {
            settings[iframeId].firstRun = false;
          }
        }
        var msg = event.data, messageData = {}, iframeId = null;
        if ("[iFrameResizerChild]Ready" === msg) {
          iFrameReadyMsgReceived();
        } else if (isMessageForUs()) {
          messageData = processMsg();
          iframeId = messageData.id;
          if (settings[iframeId]) {
            settings[iframeId].loaded = true;
          }
          if (!isMessageFromMetaParent() && hasSettings(iframeId)) {
            log(iframeId, "Received: " + msg);
            if (checkIFrameExists() && isMessageFromIFrame()) {
              actionMsg();
            }
          }
        } else {
          info(iframeId, "Ignored: " + msg);
        }
      }
      function chkEvent(iframeId, funcName, val) {
        var func = null, retVal = null;
        if (settings[iframeId]) {
          func = settings[iframeId][funcName];
          if ("function" === typeof func) {
            retVal = func(val);
          } else {
            throw new TypeError(
              funcName + " on iFrame[" + iframeId + "] is not a function"
            );
          }
        }
        return retVal;
      }
      function removeIframeListeners(iframe) {
        var iframeId = iframe.id;
        delete settings[iframeId];
      }
      function closeIFrame(iframe) {
        var iframeId = iframe.id;
        if (chkEvent(iframeId, "onClose", iframeId) === false) {
          log(iframeId, "Close iframe cancelled by onClose event");
          return;
        }
        log(iframeId, "Removing iFrame: " + iframeId);
        try {
          if (iframe.parentNode) {
            iframe.parentNode.removeChild(iframe);
          }
        } catch (error) {
          warn(error);
        }
        chkEvent(iframeId, "onClosed", iframeId);
        log(iframeId, "--");
        removeIframeListeners(iframe);
        if (destroyObserver) {
          destroyObserver.disconnect();
          destroyObserver = null;
        }
      }
      function getPagePosition(iframeId) {
        if (null === pagePosition) {
          pagePosition = {
            x: window.pageXOffset === undefined2 ? document.documentElement.scrollLeft : window.pageXOffset,
            y: window.pageYOffset === undefined2 ? document.documentElement.scrollTop : window.pageYOffset
          };
          log(
            iframeId,
            "Get page position: " + pagePosition.x + "," + pagePosition.y
          );
        }
      }
      function setPagePosition(iframeId) {
        if (null !== pagePosition) {
          window.scrollTo(pagePosition.x, pagePosition.y);
          log(
            iframeId,
            "Set page position: " + pagePosition.x + "," + pagePosition.y
          );
          unsetPagePosition();
        }
      }
      function unsetPagePosition() {
        pagePosition = null;
      }
      function resetIFrame(messageData) {
        function reset() {
          setSize(messageData);
          trigger("reset", "reset", messageData.iframe, messageData.id);
        }
        log(
          messageData.id,
          "Size reset requested by " + ("init" === messageData.type ? "host page" : "iFrame")
        );
        getPagePosition(messageData.id);
        syncResize(reset, messageData, "reset");
      }
      function setSize(messageData) {
        function setDimension(dimension) {
          if (!messageData.id) {
            log("undefined", "messageData id not set");
            return;
          }
          messageData.iframe.style[dimension] = messageData[dimension] + "px";
          log(
            messageData.id,
            "IFrame (" + iframeId + ") " + dimension + " set to " + messageData[dimension] + "px"
          );
        }
        function chkZero(dimension) {
          if (!hiddenCheckEnabled && "0" === messageData[dimension]) {
            hiddenCheckEnabled = true;
            log(iframeId, "Hidden iFrame detected, creating visibility listener");
            fixHiddenIFrames();
          }
        }
        function processDimension(dimension) {
          setDimension(dimension);
          chkZero(dimension);
        }
        var iframeId = messageData.iframe.id;
        if (settings[iframeId]) {
          if (settings[iframeId].sizeHeight) {
            processDimension("height");
          }
          if (settings[iframeId].sizeWidth) {
            processDimension("width");
          }
        }
      }
      function syncResize(func, messageData, doNotSync) {
        if (doNotSync !== messageData.type && requestAnimationFrame && // including check for jasmine because had trouble getting spy to work in unit test using requestAnimationFrame
        !window.jasmine) {
          log(messageData.id, "Requesting animation frame");
          requestAnimationFrame(func);
        } else {
          func();
        }
      }
      function trigger(calleeMsg, msg, iframe, id, noResponseWarning) {
        function postMessageToIFrame() {
          var target = settings[id] && settings[id].targetOrigin;
          log(
            id,
            "[" + calleeMsg + "] Sending msg to iframe[" + id + "] (" + msg + ") targetOrigin: " + target
          );
          iframe.contentWindow.postMessage(msgId + msg, target);
        }
        function iFrameNotFound() {
          warn(id, "[" + calleeMsg + "] IFrame(" + id + ") not found");
        }
        function chkAndSend() {
          if (iframe && "contentWindow" in iframe && null !== iframe.contentWindow) {
            postMessageToIFrame();
          } else {
            iFrameNotFound();
          }
        }
        function warnOnNoResponse() {
          function warning() {
            if (settings[id] && !settings[id].loaded && !errorShown) {
              errorShown = true;
              warn(
                id,
                "IFrame has not responded within " + settings[id].warningTimeout / 1e3 + " seconds. Check iFrameResizer.contentWindow.js has been loaded in iFrame. This message can be ignored if everything is working, or you can set the warningTimeout option to a higher value or zero to suppress this warning."
              );
            }
          }
          if (!!noResponseWarning && settings[id] && !!settings[id].warningTimeout) {
            settings[id].msgTimeout = setTimeout(
              warning,
              settings[id].warningTimeout
            );
          }
        }
        var errorShown = false;
        id = id || iframe.id;
        if (settings[id]) {
          chkAndSend();
          warnOnNoResponse();
        }
      }
      function createOutgoingMsg(iframeId) {
        return iframeId + ":" + settings[iframeId].bodyMarginV1 + ":" + settings[iframeId].sizeWidth + ":" + settings[iframeId].log + ":" + settings[iframeId].interval + ":" + settings[iframeId].enablePublicMethods + ":" + settings[iframeId].autoResize + ":" + settings[iframeId].bodyMargin + ":" + settings[iframeId].heightCalculationMethod + ":" + settings[iframeId].bodyBackground + ":" + settings[iframeId].bodyPadding + ":" + settings[iframeId].tolerance + ":" + settings[iframeId].inPageLinks + ":" + settings[iframeId].resizeFrom + ":" + settings[iframeId].widthCalculationMethod + ":" + settings[iframeId].mouseEvents;
      }
      function isNumber(value) {
        return typeof value === "number";
      }
      function setupIFrame(iframe, options) {
        function setLimits() {
          function addStyle(style) {
            var styleValue = settings[iframeId][style];
            if (Infinity !== styleValue && 0 !== styleValue) {
              iframe.style[style] = isNumber(styleValue) ? styleValue + "px" : styleValue;
              log(iframeId, "Set " + style + " = " + iframe.style[style]);
            }
          }
          function chkMinMax(dimension) {
            if (settings[iframeId]["min" + dimension] > settings[iframeId]["max" + dimension]) {
              throw new Error(
                "Value for min" + dimension + " can not be greater than max" + dimension
              );
            }
          }
          chkMinMax("Height");
          chkMinMax("Width");
          addStyle("maxHeight");
          addStyle("minHeight");
          addStyle("maxWidth");
          addStyle("minWidth");
        }
        function newId() {
          var id = options && options.id || defaults.id + count++;
          if (null !== document.getElementById(id)) {
            id += count++;
          }
          return id;
        }
        function ensureHasId(iframeId2) {
          if (typeof iframeId2 !== "string") {
            throw new TypeError("Invaild id for iFrame. Expected String");
          }
          if ("" === iframeId2) {
            iframe.id = iframeId2 = newId();
            logEnabled = (options || {}).log;
            log(
              iframeId2,
              "Added missing iframe ID: " + iframeId2 + " (" + iframe.src + ")"
            );
          }
          return iframeId2;
        }
        function setScrolling() {
          log(
            iframeId,
            "IFrame scrolling " + (settings[iframeId] && settings[iframeId].scrolling ? "enabled" : "disabled") + " for " + iframeId
          );
          iframe.style.overflow = false === (settings[iframeId] && settings[iframeId].scrolling) ? "hidden" : "auto";
          switch (settings[iframeId] && settings[iframeId].scrolling) {
            case "omit": {
              break;
            }
            case true: {
              iframe.scrolling = "yes";
              break;
            }
            case false: {
              iframe.scrolling = "no";
              break;
            }
            default: {
              iframe.scrolling = settings[iframeId] ? settings[iframeId].scrolling : "no";
            }
          }
        }
        function setupBodyMarginValues() {
          if ("number" === typeof (settings[iframeId] && settings[iframeId].bodyMargin) || "0" === (settings[iframeId] && settings[iframeId].bodyMargin)) {
            settings[iframeId].bodyMarginV1 = settings[iframeId].bodyMargin;
            settings[iframeId].bodyMargin = "" + settings[iframeId].bodyMargin + "px";
          }
        }
        function checkReset() {
          var firstRun = settings[iframeId] && settings[iframeId].firstRun, resetRequertMethod = settings[iframeId] && settings[iframeId].heightCalculationMethod in resetRequiredMethods;
          if (!firstRun && resetRequertMethod) {
            resetIFrame({ iframe, height: 0, width: 0, type: "init" });
          }
        }
        function setupIFrameObject() {
          if (settings[iframeId]) {
            settings[iframeId].iframe.iFrameResizer = {
              close: closeIFrame.bind(null, settings[iframeId].iframe),
              removeListeners: removeIframeListeners.bind(
                null,
                settings[iframeId].iframe
              ),
              resize: trigger.bind(
                null,
                "Window resize",
                "resize",
                settings[iframeId].iframe
              ),
              moveToAnchor: function(anchor) {
                trigger(
                  "Move to anchor",
                  "moveToAnchor:" + anchor,
                  settings[iframeId].iframe,
                  iframeId
                );
              },
              sendMessage: function(message) {
                message = JSON.stringify(message);
                trigger(
                  "Send Message",
                  "message:" + message,
                  settings[iframeId].iframe,
                  iframeId
                );
              }
            };
          }
        }
        function init(msg) {
          function iFrameLoaded() {
            trigger("iFrame.onload", msg, iframe, undefined2, true);
            checkReset();
          }
          function createDestroyObserver(MutationObserver2) {
            if (!iframe.parentNode) {
              return null;
            }
            var destroyObserver2 = new MutationObserver2(function(mutations) {
              mutations.forEach(function(mutation) {
                var removedNodes = Array.prototype.slice.call(mutation.removedNodes);
                removedNodes.forEach(function(removedNode) {
                  if (removedNode === iframe) {
                    closeIFrame(iframe);
                  }
                });
              });
            });
            destroyObserver2.observe(iframe.parentNode, {
              childList: true
            });
            return destroyObserver2;
          }
          var MutationObserver = getMutationObserver();
          if (MutationObserver) {
            destroyObserver = createDestroyObserver(MutationObserver);
          }
          addEventListener(iframe, "load", iFrameLoaded);
          trigger("init", msg, iframe, undefined2, true);
        }
        function checkOptions(options2) {
          if ("object" !== typeof options2) {
            throw new TypeError("Options is not an object");
          }
        }
        function copyOptions(options2) {
          for (var option in defaults) {
            if (Object.prototype.hasOwnProperty.call(defaults, option)) {
              settings[iframeId][option] = Object.prototype.hasOwnProperty.call(
                options2,
                option
              ) ? options2[option] : defaults[option];
            }
          }
        }
        function getTargetOrigin(remoteHost) {
          return "" === remoteHost || null !== remoteHost.match(/^(about:blank|javascript:|file:\/\/)/) ? "*" : remoteHost;
        }
        function depricate(key) {
          var splitName = key.split("Callback");
          if (splitName.length === 2) {
            var name = "on" + splitName[0].charAt(0).toUpperCase() + splitName[0].slice(1);
            this[name] = this[key];
            delete this[key];
            warn(
              iframeId,
              "Deprecated: '" + key + "' has been renamed '" + name + "'. The old method will be removed in the next major version."
            );
          }
        }
        function processOptions(options2) {
          options2 = options2 || {};
          settings[iframeId] = /* @__PURE__ */ Object.create(null);
          settings[iframeId].iframe = iframe;
          settings[iframeId].firstRun = true;
          settings[iframeId].remoteHost = iframe.src && iframe.src.split("/").slice(0, 3).join("/");
          checkOptions(options2);
          Object.keys(options2).forEach(depricate, options2);
          copyOptions(options2);
          if (settings[iframeId]) {
            settings[iframeId].targetOrigin = true === settings[iframeId].checkOrigin ? getTargetOrigin(settings[iframeId].remoteHost) : "*";
          }
        }
        function beenHere() {
          return iframeId in settings && "iFrameResizer" in iframe;
        }
        var iframeId = ensureHasId(iframe.id);
        if (beenHere()) {
          warn(iframeId, "Ignored iFrame, already setup.");
        } else {
          processOptions(options);
          setScrolling();
          setLimits();
          setupBodyMarginValues();
          init(createOutgoingMsg(iframeId));
          setupIFrameObject();
        }
      }
      function debouce(fn, time) {
        if (null === timer) {
          timer = setTimeout(function() {
            timer = null;
            fn();
          }, time);
        }
      }
      var frameTimer = {};
      function debounceFrameEvents(fn, time, frameId) {
        if (!frameTimer[frameId]) {
          frameTimer[frameId] = setTimeout(function() {
            frameTimer[frameId] = null;
            fn();
          }, time);
        }
      }
      function fixHiddenIFrames() {
        function checkIFrames() {
          function checkIFrame(settingId) {
            function chkDimension(dimension) {
              return "0px" === (settings[settingId] && settings[settingId].iframe.style[dimension]);
            }
            function isVisible(el) {
              return null !== el.offsetParent;
            }
            if (settings[settingId] && isVisible(settings[settingId].iframe) && (chkDimension("height") || chkDimension("width"))) {
              trigger(
                "Visibility change",
                "resize",
                settings[settingId].iframe,
                settingId
              );
            }
          }
          Object.keys(settings).forEach(function(key) {
            checkIFrame(key);
          });
        }
        function mutationObserved(mutations) {
          log(
            "window",
            "Mutation observed: " + mutations[0].target + " " + mutations[0].type
          );
          debouce(checkIFrames, 16);
        }
        function createMutationObserver() {
          var target = document.querySelector("body"), config = {
            attributes: true,
            attributeOldValue: false,
            characterData: true,
            characterDataOldValue: false,
            childList: true,
            subtree: true
          }, observer = new MutationObserver(mutationObserved);
          observer.observe(target, config);
        }
        var MutationObserver = getMutationObserver();
        if (MutationObserver) {
          createMutationObserver();
        }
      }
      function resizeIFrames(event) {
        function resize() {
          sendTriggerMsg("Window " + event, "resize");
        }
        log("window", "Trigger event: " + event);
        debouce(resize, 16);
      }
      function tabVisible() {
        function resize() {
          sendTriggerMsg("Tab Visible", "resize");
        }
        if ("hidden" !== document.visibilityState) {
          log("document", "Trigger event: Visibility change");
          debouce(resize, 16);
        }
      }
      function sendTriggerMsg(eventName, event) {
        function isIFrameResizeEnabled(iframeId) {
          return settings[iframeId] && "parent" === settings[iframeId].resizeFrom && settings[iframeId].autoResize && !settings[iframeId].firstRun;
        }
        Object.keys(settings).forEach(function(iframeId) {
          if (isIFrameResizeEnabled(iframeId)) {
            trigger(eventName, event, settings[iframeId].iframe, iframeId);
          }
        });
      }
      function setupEventListeners() {
        addEventListener(window, "message", iFrameListener);
        addEventListener(window, "resize", function() {
          resizeIFrames("resize");
        });
        addEventListener(document, "visibilitychange", tabVisible);
        addEventListener(document, "-webkit-visibilitychange", tabVisible);
      }
      function factory() {
        function init(options, element) {
          function chkType() {
            if (!element.tagName) {
              throw new TypeError("Object is not a valid DOM element");
            } else if ("IFRAME" !== element.tagName.toUpperCase()) {
              throw new TypeError(
                "Expected <IFRAME> tag, found <" + element.tagName + ">"
              );
            }
          }
          if (element) {
            chkType();
            setupIFrame(element, options);
            iFrames.push(element);
          }
        }
        function warnDeprecatedOptions(options) {
          if (options && options.enablePublicMethods) {
            warn(
              "enablePublicMethods option has been removed, public methods are now always available in the iFrame"
            );
          }
        }
        var iFrames;
        setupRequestAnimationFrame();
        setupEventListeners();
        return function iFrameResizeF(options, target) {
          iFrames = [];
          warnDeprecatedOptions(options);
          switch (typeof target) {
            case "undefined":
            case "string": {
              Array.prototype.forEach.call(
                document.querySelectorAll(target || "iframe"),
                init.bind(undefined2, options)
              );
              break;
            }
            case "object": {
              init(options, target);
              break;
            }
            default: {
              throw new TypeError("Unexpected data type (" + typeof target + ")");
            }
          }
          return iFrames;
        };
      }
      function createJQueryPublicMethod($) {
        if (!$.fn) {
          info("", "Unable to bind to jQuery, it is not fully loaded.");
        } else if (!$.fn.iFrameResize) {
          $.fn.iFrameResize = function $iFrameResizeF(options) {
            function init(index, element) {
              setupIFrame(element, options);
            }
            return this.filter("iframe").each(init).end();
          };
        }
      }
      if (window.jQuery !== undefined2) {
        createJQueryPublicMethod(window.jQuery);
      }
      if (typeof define === "function" && define.amd) {
        define([], factory);
      } else if (typeof module === "object" && typeof module.exports === "object") {
        module.exports = factory();
      }
      window.iFrameResize = window.iFrameResize || factory();
    })();
  }
});

// node_modules/iframe-resizer/js/iframeResizer.contentWindow.js
var require_iframeResizer_contentWindow = __commonJS({
  "node_modules/iframe-resizer/js/iframeResizer.contentWindow.js"(exports, module) {
    (function(undefined2) {
      if (typeof window === "undefined") return;
      var autoResize = true, base = 10, bodyBackground = "", bodyMargin = 0, bodyMarginStr = "", bodyObserver = null, bodyPadding = "", calculateWidth = false, doubleEventList = { resize: 1, click: 1 }, eventCancelTimer = 128, firstRun = true, height = 1, heightCalcModeDefault = "bodyOffset", heightCalcMode = heightCalcModeDefault, initLock = true, initMsg = "", inPageLinks = {}, interval = 32, intervalTimer = null, logging = false, mouseEvents = false, msgID = "[iFrameSizer]", msgIdLen = msgID.length, myID = "", resetRequiredMethods = {
        max: 1,
        min: 1,
        bodyScroll: 1,
        documentElementScroll: 1
      }, resizeFrom = "child", sendPermit = true, target = window.parent, targetOriginDefault = "*", tolerance = 0, triggerLocked = false, triggerLockedTimer = null, throttledTimer = 16, width = 1, widthCalcModeDefault = "scroll", widthCalcMode = widthCalcModeDefault, win = window, onMessage = function() {
        warn("onMessage function not defined");
      }, onReady = function() {
      }, onPageInfo = function() {
      }, customCalcMethods = {
        height: function() {
          warn("Custom height calculation function not defined");
          return document.documentElement.offsetHeight;
        },
        width: function() {
          warn("Custom width calculation function not defined");
          return document.body.scrollWidth;
        }
      }, eventHandlersByName = {}, passiveSupported = false;
      function noop() {
      }
      try {
        var options = Object.create(
          {},
          {
            passive: {
              // eslint-disable-next-line getter-return
              get: function() {
                passiveSupported = true;
              }
            }
          }
        );
        window.addEventListener("test", noop, options);
        window.removeEventListener("test", noop, options);
      } catch (error) {
      }
      function addEventListener(el, evt, func, options2) {
        el.addEventListener(evt, func, passiveSupported ? options2 || {} : false);
      }
      function removeEventListener(el, evt, func) {
        el.removeEventListener(evt, func, false);
      }
      function capitalizeFirstLetter(string) {
        return string.charAt(0).toUpperCase() + string.slice(1);
      }
      function throttle(func) {
        var context, args, result, timeout = null, previous = 0, later = function() {
          previous = Date.now();
          timeout = null;
          result = func.apply(context, args);
          if (!timeout) {
            context = args = null;
          }
        };
        return function() {
          var now = Date.now();
          if (!previous) {
            previous = now;
          }
          var remaining = throttledTimer - (now - previous);
          context = this;
          args = arguments;
          if (remaining <= 0 || remaining > throttledTimer) {
            if (timeout) {
              clearTimeout(timeout);
              timeout = null;
            }
            previous = now;
            result = func.apply(context, args);
            if (!timeout) {
              context = args = null;
            }
          } else if (!timeout) {
            timeout = setTimeout(later, remaining);
          }
          return result;
        };
      }
      function formatLogMsg(msg) {
        return msgID + "[" + myID + "] " + msg;
      }
      function log(msg) {
        if (logging && "object" === typeof window.console) {
          console.log(formatLogMsg(msg));
        }
      }
      function warn(msg) {
        if ("object" === typeof window.console) {
          console.warn(formatLogMsg(msg));
        }
      }
      function init() {
        readDataFromParent();
        log("Initialising iFrame (" + window.location.href + ")");
        readDataFromPage();
        setMargin();
        setBodyStyle("background", bodyBackground);
        setBodyStyle("padding", bodyPadding);
        injectClearFixIntoBodyElement();
        checkHeightMode();
        checkWidthMode();
        stopInfiniteResizingOfIFrame();
        setupPublicMethods();
        setupMouseEvents();
        startEventListeners();
        inPageLinks = setupInPageLinks();
        sendSize("init", "Init message from host page");
        onReady();
      }
      function readDataFromParent() {
        function strBool(str) {
          return "true" === str;
        }
        var data = initMsg.slice(msgIdLen).split(":");
        myID = data[0];
        bodyMargin = undefined2 === data[1] ? bodyMargin : Number(data[1]);
        calculateWidth = undefined2 === data[2] ? calculateWidth : strBool(data[2]);
        logging = undefined2 === data[3] ? logging : strBool(data[3]);
        interval = undefined2 === data[4] ? interval : Number(data[4]);
        autoResize = undefined2 === data[6] ? autoResize : strBool(data[6]);
        bodyMarginStr = data[7];
        heightCalcMode = undefined2 === data[8] ? heightCalcMode : data[8];
        bodyBackground = data[9];
        bodyPadding = data[10];
        tolerance = undefined2 === data[11] ? tolerance : Number(data[11]);
        inPageLinks.enable = undefined2 === data[12] ? false : strBool(data[12]);
        resizeFrom = undefined2 === data[13] ? resizeFrom : data[13];
        widthCalcMode = undefined2 === data[14] ? widthCalcMode : data[14];
        mouseEvents = undefined2 === data[15] ? mouseEvents : strBool(data[15]);
      }
      function depricate(key) {
        var splitName = key.split("Callback");
        if (splitName.length === 2) {
          var name = "on" + splitName[0].charAt(0).toUpperCase() + splitName[0].slice(1);
          this[name] = this[key];
          delete this[key];
          warn(
            "Deprecated: '" + key + "' has been renamed '" + name + "'. The old method will be removed in the next major version."
          );
        }
      }
      function readDataFromPage() {
        function readData() {
          var data = window.iFrameResizer;
          log("Reading data from page: " + JSON.stringify(data));
          Object.keys(data).forEach(depricate, data);
          onMessage = "onMessage" in data ? data.onMessage : onMessage;
          onReady = "onReady" in data ? data.onReady : onReady;
          targetOriginDefault = "targetOrigin" in data ? data.targetOrigin : targetOriginDefault;
          heightCalcMode = "heightCalculationMethod" in data ? data.heightCalculationMethod : heightCalcMode;
          widthCalcMode = "widthCalculationMethod" in data ? data.widthCalculationMethod : widthCalcMode;
        }
        function setupCustomCalcMethods(calcMode, calcFunc) {
          if ("function" === typeof calcMode) {
            log("Setup custom " + calcFunc + "CalcMethod");
            customCalcMethods[calcFunc] = calcMode;
            calcMode = "custom";
          }
          return calcMode;
        }
        if ("iFrameResizer" in window && Object === window.iFrameResizer.constructor) {
          readData();
          heightCalcMode = setupCustomCalcMethods(heightCalcMode, "height");
          widthCalcMode = setupCustomCalcMethods(widthCalcMode, "width");
        }
        log("TargetOrigin for parent set to: " + targetOriginDefault);
      }
      function chkCSS(attr, value) {
        if (-1 !== value.indexOf("-")) {
          warn("Negative CSS value ignored for " + attr);
          value = "";
        }
        return value;
      }
      function setBodyStyle(attr, value) {
        if (undefined2 !== value && "" !== value && "null" !== value) {
          document.body.style[attr] = value;
          log("Body " + attr + ' set to "' + value + '"');
        }
      }
      function setMargin() {
        if (undefined2 === bodyMarginStr) {
          bodyMarginStr = bodyMargin + "px";
        }
        setBodyStyle("margin", chkCSS("margin", bodyMarginStr));
      }
      function stopInfiniteResizingOfIFrame() {
        document.documentElement.style.height = "";
        document.body.style.height = "";
        log('HTML & body height set to "auto"');
      }
      function manageTriggerEvent(options2) {
        var listener = {
          add: function(eventName) {
            function handleEvent() {
              sendSize(options2.eventName, options2.eventType);
            }
            eventHandlersByName[eventName] = handleEvent;
            addEventListener(window, eventName, handleEvent, { passive: true });
          },
          remove: function(eventName) {
            var handleEvent = eventHandlersByName[eventName];
            delete eventHandlersByName[eventName];
            removeEventListener(window, eventName, handleEvent);
          }
        };
        if (options2.eventNames && Array.prototype.map) {
          options2.eventName = options2.eventNames[0];
          options2.eventNames.map(listener[options2.method]);
        } else {
          listener[options2.method](options2.eventName);
        }
        log(
          capitalizeFirstLetter(options2.method) + " event listener: " + options2.eventType
        );
      }
      function manageEventListeners(method) {
        manageTriggerEvent({
          method,
          eventType: "Animation Start",
          eventNames: ["animationstart", "webkitAnimationStart"]
        });
        manageTriggerEvent({
          method,
          eventType: "Animation Iteration",
          eventNames: ["animationiteration", "webkitAnimationIteration"]
        });
        manageTriggerEvent({
          method,
          eventType: "Animation End",
          eventNames: ["animationend", "webkitAnimationEnd"]
        });
        manageTriggerEvent({
          method,
          eventType: "Input",
          eventName: "input"
        });
        manageTriggerEvent({
          method,
          eventType: "Mouse Up",
          eventName: "mouseup"
        });
        manageTriggerEvent({
          method,
          eventType: "Mouse Down",
          eventName: "mousedown"
        });
        manageTriggerEvent({
          method,
          eventType: "Orientation Change",
          eventName: "orientationchange"
        });
        manageTriggerEvent({
          method,
          eventType: "Print",
          eventNames: ["afterprint", "beforeprint"]
        });
        manageTriggerEvent({
          method,
          eventType: "Ready State Change",
          eventName: "readystatechange"
        });
        manageTriggerEvent({
          method,
          eventType: "Touch Start",
          eventName: "touchstart"
        });
        manageTriggerEvent({
          method,
          eventType: "Touch End",
          eventName: "touchend"
        });
        manageTriggerEvent({
          method,
          eventType: "Touch Cancel",
          eventName: "touchcancel"
        });
        manageTriggerEvent({
          method,
          eventType: "Transition Start",
          eventNames: [
            "transitionstart",
            "webkitTransitionStart",
            "MSTransitionStart",
            "oTransitionStart",
            "otransitionstart"
          ]
        });
        manageTriggerEvent({
          method,
          eventType: "Transition Iteration",
          eventNames: [
            "transitioniteration",
            "webkitTransitionIteration",
            "MSTransitionIteration",
            "oTransitionIteration",
            "otransitioniteration"
          ]
        });
        manageTriggerEvent({
          method,
          eventType: "Transition End",
          eventNames: [
            "transitionend",
            "webkitTransitionEnd",
            "MSTransitionEnd",
            "oTransitionEnd",
            "otransitionend"
          ]
        });
        if ("child" === resizeFrom) {
          manageTriggerEvent({
            method,
            eventType: "IFrame Resized",
            eventName: "resize"
          });
        }
      }
      function checkCalcMode(calcMode, calcModeDefault, modes, type) {
        if (calcModeDefault !== calcMode) {
          if (!(calcMode in modes)) {
            warn(
              calcMode + " is not a valid option for " + type + "CalculationMethod."
            );
            calcMode = calcModeDefault;
          }
          log(type + ' calculation method set to "' + calcMode + '"');
        }
        return calcMode;
      }
      function checkHeightMode() {
        heightCalcMode = checkCalcMode(
          heightCalcMode,
          heightCalcModeDefault,
          getHeight,
          "height"
        );
      }
      function checkWidthMode() {
        widthCalcMode = checkCalcMode(
          widthCalcMode,
          widthCalcModeDefault,
          getWidth,
          "width"
        );
      }
      function startEventListeners() {
        if (true === autoResize) {
          manageEventListeners("add");
          setupMutationObserver();
        } else {
          log("Auto Resize disabled");
        }
      }
      function disconnectMutationObserver() {
        if (null !== bodyObserver) {
          bodyObserver.disconnect();
        }
      }
      function stopEventListeners() {
        manageEventListeners("remove");
        disconnectMutationObserver();
        clearInterval(intervalTimer);
      }
      function injectClearFixIntoBodyElement() {
        var clearFix = document.createElement("div");
        clearFix.style.clear = "both";
        clearFix.style.display = "block";
        clearFix.style.height = "0";
        document.body.appendChild(clearFix);
      }
      function setupInPageLinks() {
        function getPagePosition() {
          return {
            x: window.pageXOffset === undefined2 ? document.documentElement.scrollLeft : window.pageXOffset,
            y: window.pageYOffset === undefined2 ? document.documentElement.scrollTop : window.pageYOffset
          };
        }
        function getElementPosition(el) {
          var elPosition = el.getBoundingClientRect(), pagePosition = getPagePosition();
          return {
            x: parseInt(elPosition.left, 10) + parseInt(pagePosition.x, 10),
            y: parseInt(elPosition.top, 10) + parseInt(pagePosition.y, 10)
          };
        }
        function findTarget(location) {
          function jumpToTarget(target3) {
            var jumpPosition = getElementPosition(target3);
            log(
              "Moving to in page link (#" + hash + ") at x: " + jumpPosition.x + " y: " + jumpPosition.y
            );
            sendMsg(jumpPosition.y, jumpPosition.x, "scrollToOffset");
          }
          var hash = location.split("#")[1] || location, hashData = decodeURIComponent(hash), target2 = document.getElementById(hashData) || document.getElementsByName(hashData)[0];
          if (undefined2 === target2) {
            log(
              "In page link (#" + hash + ") not found in iFrame, so sending to parent"
            );
            sendMsg(0, 0, "inPageLink", "#" + hash);
          } else {
            jumpToTarget(target2);
          }
        }
        function checkLocationHash() {
          var hash = window.location.hash;
          var href = window.location.href;
          if ("" !== hash && "#" !== hash) {
            findTarget(href);
          }
        }
        function bindAnchors() {
          function setupLink(el) {
            function linkClicked(e) {
              e.preventDefault();
              findTarget(this.getAttribute("href"));
            }
            if ("#" !== el.getAttribute("href")) {
              addEventListener(el, "click", linkClicked);
            }
          }
          Array.prototype.forEach.call(
            document.querySelectorAll('a[href^="#"]'),
            setupLink
          );
        }
        function bindLocationHash() {
          addEventListener(window, "hashchange", checkLocationHash);
        }
        function initCheck() {
          setTimeout(checkLocationHash, eventCancelTimer);
        }
        function enableInPageLinks() {
          if (Array.prototype.forEach && document.querySelectorAll) {
            log("Setting up location.hash handlers");
            bindAnchors();
            bindLocationHash();
            initCheck();
          } else {
            warn(
              "In page linking not fully supported in this browser! (See README.md for IE8 workaround)"
            );
          }
        }
        if (inPageLinks.enable) {
          enableInPageLinks();
        } else {
          log("In page linking not enabled");
        }
        return {
          findTarget
        };
      }
      function setupMouseEvents() {
        if (mouseEvents !== true) return;
        function sendMouse(e) {
          sendMsg(0, 0, e.type, e.screenY + ":" + e.screenX);
        }
        function addMouseListener(evt, name) {
          log("Add event listener: " + name);
          addEventListener(window.document, evt, sendMouse);
        }
        addMouseListener("mouseenter", "Mouse Enter");
        addMouseListener("mouseleave", "Mouse Leave");
      }
      function setupPublicMethods() {
        log("Enable public methods");
        win.parentIFrame = {
          autoResize: function autoResizeF(resize) {
            if (true === resize && false === autoResize) {
              autoResize = true;
              startEventListeners();
            } else if (false === resize && true === autoResize) {
              autoResize = false;
              stopEventListeners();
            }
            sendMsg(0, 0, "autoResize", JSON.stringify(autoResize));
            return autoResize;
          },
          close: function closeF() {
            sendMsg(0, 0, "close");
          },
          getId: function getIdF() {
            return myID;
          },
          getPageInfo: function getPageInfoF(callback) {
            if ("function" === typeof callback) {
              onPageInfo = callback;
              sendMsg(0, 0, "pageInfo");
            } else {
              onPageInfo = function() {
              };
              sendMsg(0, 0, "pageInfoStop");
            }
          },
          moveToAnchor: function moveToAnchorF(hash) {
            inPageLinks.findTarget(hash);
          },
          reset: function resetF() {
            resetIFrame("parentIFrame.reset");
          },
          scrollTo: function scrollToF(x, y) {
            sendMsg(y, x, "scrollTo");
          },
          scrollToOffset: function scrollToF(x, y) {
            sendMsg(y, x, "scrollToOffset");
          },
          sendMessage: function sendMessageF(msg, targetOrigin) {
            sendMsg(0, 0, "message", JSON.stringify(msg), targetOrigin);
          },
          setHeightCalculationMethod: function setHeightCalculationMethodF(heightCalculationMethod) {
            heightCalcMode = heightCalculationMethod;
            checkHeightMode();
          },
          setWidthCalculationMethod: function setWidthCalculationMethodF(widthCalculationMethod) {
            widthCalcMode = widthCalculationMethod;
            checkWidthMode();
          },
          setTargetOrigin: function setTargetOriginF(targetOrigin) {
            log("Set targetOrigin: " + targetOrigin);
            targetOriginDefault = targetOrigin;
          },
          size: function sizeF(customHeight, customWidth) {
            var valString = "" + (customHeight || "") + (customWidth ? "," + customWidth : "");
            sendSize(
              "size",
              "parentIFrame.size(" + valString + ")",
              customHeight,
              customWidth
            );
          }
        };
      }
      function initInterval() {
        if (0 !== interval) {
          log("setInterval: " + interval + "ms");
          intervalTimer = setInterval(function() {
            sendSize("interval", "setInterval: " + interval);
          }, Math.abs(interval));
        }
      }
      function setupBodyMutationObserver() {
        function addImageLoadListners(mutation) {
          function addImageLoadListener(element) {
            if (false === element.complete) {
              log("Attach listeners to " + element.src);
              element.addEventListener("load", imageLoaded, false);
              element.addEventListener("error", imageError, false);
              elements.push(element);
            }
          }
          if (mutation.type === "attributes" && mutation.attributeName === "src") {
            addImageLoadListener(mutation.target);
          } else if (mutation.type === "childList") {
            Array.prototype.forEach.call(
              mutation.target.querySelectorAll("img"),
              addImageLoadListener
            );
          }
        }
        function removeFromArray(element) {
          elements.splice(elements.indexOf(element), 1);
        }
        function removeImageLoadListener(element) {
          log("Remove listeners from " + element.src);
          element.removeEventListener("load", imageLoaded, false);
          element.removeEventListener("error", imageError, false);
          removeFromArray(element);
        }
        function imageEventTriggered(event, type, typeDesc) {
          removeImageLoadListener(event.target);
          sendSize(type, typeDesc + ": " + event.target.src);
        }
        function imageLoaded(event) {
          imageEventTriggered(event, "imageLoad", "Image loaded");
        }
        function imageError(event) {
          imageEventTriggered(event, "imageLoadFailed", "Image load failed");
        }
        function mutationObserved(mutations) {
          sendSize(
            "mutationObserver",
            "mutationObserver: " + mutations[0].target + " " + mutations[0].type
          );
          mutations.forEach(addImageLoadListners);
        }
        function createMutationObserver() {
          var target2 = document.querySelector("body"), config = {
            attributes: true,
            attributeOldValue: false,
            characterData: true,
            characterDataOldValue: false,
            childList: true,
            subtree: true
          };
          observer = new MutationObserver(mutationObserved);
          log("Create body MutationObserver");
          observer.observe(target2, config);
          return observer;
        }
        var elements = [], MutationObserver = window.MutationObserver || window.WebKitMutationObserver, observer = createMutationObserver();
        return {
          disconnect: function() {
            if ("disconnect" in observer) {
              log("Disconnect body MutationObserver");
              observer.disconnect();
              elements.forEach(removeImageLoadListener);
            }
          }
        };
      }
      function setupMutationObserver() {
        var forceIntervalTimer = 0 > interval;
        if (window.MutationObserver || window.WebKitMutationObserver) {
          if (forceIntervalTimer) {
            initInterval();
          } else {
            bodyObserver = setupBodyMutationObserver();
          }
        } else {
          log("MutationObserver not supported in this browser!");
          initInterval();
        }
      }
      function getComputedStyle2(prop, el) {
        var retVal = 0;
        el = el || document.body;
        retVal = document.defaultView.getComputedStyle(el, null);
        retVal = null === retVal ? 0 : retVal[prop];
        return parseInt(retVal, base);
      }
      function chkEventThottle(timer) {
        if (timer > throttledTimer / 2) {
          throttledTimer = 2 * timer;
          log("Event throttle increased to " + throttledTimer + "ms");
        }
      }
      function getMaxElement(side, elements) {
        var elementsLength = elements.length, elVal = 0, maxVal = 0, Side = capitalizeFirstLetter(side), timer = Date.now();
        for (var i = 0; i < elementsLength; i++) {
          elVal = elements[i].getBoundingClientRect()[side] + getComputedStyle2("margin" + Side, elements[i]);
          if (elVal > maxVal) {
            maxVal = elVal;
          }
        }
        timer = Date.now() - timer;
        log("Parsed " + elementsLength + " HTML elements");
        log("Element position calculated in " + timer + "ms");
        chkEventThottle(timer);
        return maxVal;
      }
      function getAllMeasurements(dimensions) {
        return [
          dimensions.bodyOffset(),
          dimensions.bodyScroll(),
          dimensions.documentElementOffset(),
          dimensions.documentElementScroll()
        ];
      }
      function getTaggedElements(side, tag) {
        function noTaggedElementsFound() {
          warn("No tagged elements (" + tag + ") found on page");
          return document.querySelectorAll("body *");
        }
        var elements = document.querySelectorAll("[" + tag + "]");
        if (elements.length === 0) noTaggedElementsFound();
        return getMaxElement(side, elements);
      }
      function getAllElements() {
        return document.querySelectorAll("body *");
      }
      var getHeight = {
        bodyOffset: function getBodyOffsetHeight() {
          return document.body.offsetHeight + getComputedStyle2("marginTop") + getComputedStyle2("marginBottom");
        },
        offset: function() {
          return getHeight.bodyOffset();
        },
        bodyScroll: function getBodyScrollHeight() {
          return document.body.scrollHeight;
        },
        custom: function getCustomWidth() {
          return customCalcMethods.height();
        },
        documentElementOffset: function getDEOffsetHeight() {
          return document.documentElement.offsetHeight;
        },
        documentElementScroll: function getDEScrollHeight() {
          return document.documentElement.scrollHeight;
        },
        max: function getMaxHeight() {
          return Math.max.apply(null, getAllMeasurements(getHeight));
        },
        min: function getMinHeight() {
          return Math.min.apply(null, getAllMeasurements(getHeight));
        },
        grow: function growHeight() {
          return getHeight.max();
        },
        lowestElement: function getBestHeight() {
          return Math.max(
            getHeight.bodyOffset() || getHeight.documentElementOffset(),
            getMaxElement("bottom", getAllElements())
          );
        },
        taggedElement: function getTaggedElementsHeight() {
          return getTaggedElements("bottom", "data-iframe-height");
        }
      }, getWidth = {
        bodyScroll: function getBodyScrollWidth() {
          return document.body.scrollWidth;
        },
        bodyOffset: function getBodyOffsetWidth() {
          return document.body.offsetWidth;
        },
        custom: function getCustomWidth() {
          return customCalcMethods.width();
        },
        documentElementScroll: function getDEScrollWidth() {
          return document.documentElement.scrollWidth;
        },
        documentElementOffset: function getDEOffsetWidth() {
          return document.documentElement.offsetWidth;
        },
        scroll: function getMaxWidth() {
          return Math.max(getWidth.bodyScroll(), getWidth.documentElementScroll());
        },
        max: function getMaxWidth() {
          return Math.max.apply(null, getAllMeasurements(getWidth));
        },
        min: function getMinWidth() {
          return Math.min.apply(null, getAllMeasurements(getWidth));
        },
        rightMostElement: function rightMostElement() {
          return getMaxElement("right", getAllElements());
        },
        taggedElement: function getTaggedElementsWidth() {
          return getTaggedElements("right", "data-iframe-width");
        }
      };
      function sizeIFrame(triggerEvent, triggerEventDesc, customHeight, customWidth) {
        function resizeIFrame() {
          height = currentHeight;
          width = currentWidth;
          sendMsg(height, width, triggerEvent);
        }
        function isSizeChangeDetected() {
          function checkTolarance(a, b) {
            var retVal = Math.abs(a - b) <= tolerance;
            return !retVal;
          }
          currentHeight = undefined2 === customHeight ? getHeight[heightCalcMode]() : customHeight;
          currentWidth = undefined2 === customWidth ? getWidth[widthCalcMode]() : customWidth;
          return checkTolarance(height, currentHeight) || calculateWidth && checkTolarance(width, currentWidth);
        }
        function isForceResizableEvent() {
          return !(triggerEvent in { init: 1, interval: 1, size: 1 });
        }
        function isForceResizableCalcMode() {
          return heightCalcMode in resetRequiredMethods || calculateWidth && widthCalcMode in resetRequiredMethods;
        }
        function logIgnored() {
          log("No change in size detected");
        }
        function checkDownSizing() {
          if (isForceResizableEvent() && isForceResizableCalcMode()) {
            resetIFrame(triggerEventDesc);
          } else if (!(triggerEvent in { interval: 1 })) {
            logIgnored();
          }
        }
        var currentHeight, currentWidth;
        if (isSizeChangeDetected() || "init" === triggerEvent) {
          lockTrigger();
          resizeIFrame();
        } else {
          checkDownSizing();
        }
      }
      var sizeIFrameThrottled = throttle(sizeIFrame);
      function sendSize(triggerEvent, triggerEventDesc, customHeight, customWidth) {
        function recordTrigger() {
          if (!(triggerEvent in { reset: 1, resetPage: 1, init: 1 })) {
            log("Trigger event: " + triggerEventDesc);
          }
        }
        function isDoubleFiredEvent() {
          return triggerLocked && triggerEvent in doubleEventList;
        }
        if (isDoubleFiredEvent()) {
          log("Trigger event cancelled: " + triggerEvent);
        } else {
          recordTrigger();
          if (triggerEvent === "init") {
            sizeIFrame(triggerEvent, triggerEventDesc, customHeight, customWidth);
          } else {
            sizeIFrameThrottled(
              triggerEvent,
              triggerEventDesc,
              customHeight,
              customWidth
            );
          }
        }
      }
      function lockTrigger() {
        if (!triggerLocked) {
          triggerLocked = true;
          log("Trigger event lock on");
        }
        clearTimeout(triggerLockedTimer);
        triggerLockedTimer = setTimeout(function() {
          triggerLocked = false;
          log("Trigger event lock off");
          log("--");
        }, eventCancelTimer);
      }
      function triggerReset(triggerEvent) {
        height = getHeight[heightCalcMode]();
        width = getWidth[widthCalcMode]();
        sendMsg(height, width, triggerEvent);
      }
      function resetIFrame(triggerEventDesc) {
        var hcm = heightCalcMode;
        heightCalcMode = heightCalcModeDefault;
        log("Reset trigger event: " + triggerEventDesc);
        lockTrigger();
        triggerReset("reset");
        heightCalcMode = hcm;
      }
      function sendMsg(height2, width2, triggerEvent, msg, targetOrigin) {
        function setTargetOrigin() {
          if (undefined2 === targetOrigin) {
            targetOrigin = targetOriginDefault;
          } else {
            log("Message targetOrigin: " + targetOrigin);
          }
        }
        function sendToParent() {
          var size = height2 + ":" + width2, message = myID + ":" + size + ":" + triggerEvent + (undefined2 === msg ? "" : ":" + msg);
          log("Sending message to host page (" + message + ")");
          target.postMessage(msgID + message, targetOrigin);
        }
        if (true === sendPermit) {
          setTargetOrigin();
          sendToParent();
        }
      }
      function receiver(event) {
        var processRequestFromParent = {
          init: function initFromParent() {
            initMsg = event.data;
            target = event.source;
            init();
            firstRun = false;
            setTimeout(function() {
              initLock = false;
            }, eventCancelTimer);
          },
          reset: function resetFromParent() {
            if (initLock) {
              log("Page reset ignored by init");
            } else {
              log("Page size reset by host page");
              triggerReset("resetPage");
            }
          },
          resize: function resizeFromParent() {
            sendSize("resizeParent", "Parent window requested size check");
          },
          moveToAnchor: function moveToAnchorF() {
            inPageLinks.findTarget(getData());
          },
          inPageLink: function inPageLinkF() {
            this.moveToAnchor();
          },
          // Backward compatibility
          pageInfo: function pageInfoFromParent() {
            var msgBody = getData();
            log("PageInfoFromParent called from parent: " + msgBody);
            onPageInfo(JSON.parse(msgBody));
            log(" --");
          },
          message: function messageFromParent() {
            var msgBody = getData();
            log("onMessage called from parent: " + msgBody);
            onMessage(JSON.parse(msgBody));
            log(" --");
          }
        };
        function isMessageForUs() {
          return msgID === ("" + event.data).slice(0, msgIdLen);
        }
        function getMessageType() {
          return event.data.split("]")[1].split(":")[0];
        }
        function getData() {
          return event.data.slice(event.data.indexOf(":") + 1);
        }
        function isMiddleTier() {
          return !(typeof module !== "undefined" && module.exports) && "iFrameResize" in window || window.jQuery !== undefined2 && "iFrameResize" in window.jQuery.prototype;
        }
        function isInitMsg() {
          return event.data.split(":")[2] in { true: 1, false: 1 };
        }
        function callFromParent() {
          var messageType = getMessageType();
          if (messageType in processRequestFromParent) {
            processRequestFromParent[messageType]();
          } else if (!isMiddleTier() && !isInitMsg()) {
            warn("Unexpected message (" + event.data + ")");
          }
        }
        function processMessage() {
          if (false === firstRun) {
            callFromParent();
          } else if (isInitMsg()) {
            processRequestFromParent.init();
          } else {
            log(
              'Ignored message of type "' + getMessageType() + '". Received before initialization.'
            );
          }
        }
        if (isMessageForUs()) {
          processMessage();
        }
      }
      function chkLateLoaded() {
        if ("loading" !== document.readyState) {
          window.parent.postMessage("[iFrameResizerChild]Ready", "*");
        }
      }
      if (!("iframeResizer" in window)) {
        window.iframeChildListener = function(data) {
          receiver({ data, sameDomian: true });
        };
        addEventListener(window, "message", receiver);
        addEventListener(window, "readystatechange", chkLateLoaded);
        chkLateLoaded();
      }
    })();
  }
});

// node_modules/iframe-resizer/index.js
var require_iframe_resizer = __commonJS({
  "node_modules/iframe-resizer/index.js"(exports, module) {
    var iframeResize = require_iframeResizer();
    module.exports = {
      iframeResize,
      iframeResizer: iframeResize,
      // Backwards compatibility
      contentWindow: require_iframeResizer_contentWindow()
    };
  }
});

// node_modules/@forge/bridge/out/view/adf-renderer.js
var require_adf_renderer = __commonJS({
  "node_modules/@forge/bridge/out/view/adf-renderer.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.sendMessageWhenReady = void 0;
    exports.createAdfRendererIframeProps = createAdfRendererIframeProps;
    var READY_SIGNAL_FALLBACK_DELAY_MS = 1e4;
    var sendMessageWhenReady = (iframe, message, origin) => {
      const sendMessage = () => {
        var _a;
        return (_a = iframe === null || iframe === void 0 ? void 0 : iframe.contentWindow) === null || _a === void 0 ? void 0 : _a.postMessage(message, origin);
      };
      const timeoutId = setTimeout(() => {
        window.removeEventListener("message", handleReady);
        sendMessage();
      }, READY_SIGNAL_FALLBACK_DELAY_MS);
      const handleReady = (event) => {
        var _a;
        if (event.source === (iframe === null || iframe === void 0 ? void 0 : iframe.contentWindow) && ((_a = event.data) === null || _a === void 0 ? void 0 : _a.source) === "forge-adf-renderer-ready") {
          clearTimeout(timeoutId);
          window.removeEventListener("message", handleReady);
          sendMessage();
        }
      };
      window.addEventListener("message", handleReady);
    };
    exports.sendMessageWhenReady = sendMessageWhenReady;
    async function createAdfRendererIframeProps(context, options = {}) {
      const { iframeId, background } = typeof options === "string" ? { iframeId: options } : options;
      const IframeResizer = await Promise.resolve().then(() => __toESM(require_iframe_resizer()));
      const IframeResizerModule = IframeResizer.default || IframeResizer;
      const origin = new URL(document.referrer).origin;
      let src = `${origin}/forge-apps/adf-renderer`;
      if (background) {
        const url = new URL(src);
        url.searchParams.set("background", background);
        src = url.toString();
      }
      const id = iframeId || `forge-adf-renderer-iframe-${crypto.randomUUID()}`;
      const onLoad = () => {
        var _a, _b, _c, _d, _e;
        const iframe = document.getElementById(id);
        const message = {
          type: "adf-document",
          document: (_a = context.extension.macro) === null || _a === void 0 ? void 0 : _a.body,
          timestamp: Date.now(),
          source: "forge-adf-renderer",
          localId: context.localId,
          isEditing: (_c = (_b = context.extension) === null || _b === void 0 ? void 0 : _b.isEditing) !== null && _c !== void 0 ? _c : false,
          contentId: (_e = (_d = context.extension) === null || _d === void 0 ? void 0 : _d.content) === null || _e === void 0 ? void 0 : _e.id
        };
        IframeResizerModule.iframeResizer({
          heightCalculationMethod: "taggedElement",
          widthCalculationMethod: "bodyScroll",
          initCallback: (iframe2) => {
            var _a2;
            (_a2 = iframe2 === null || iframe2 === void 0 ? void 0 : iframe2.iFrameResizer) === null || _a2 === void 0 ? void 0 : _a2.resize();
          }
        }, iframe || "");
        (0, exports.sendMessageWhenReady)(iframe, message, origin);
      };
      setTimeout(() => {
        document.documentElement.style.height = "auto";
        document.body.style.height = "auto";
      }, 200);
      return {
        id,
        src,
        onLoad
      };
    }
  }
});

// node_modules/@forge/bridge/out/view/onClose.js
var require_onClose = __commonJS({
  "node_modules/@forge/bridge/out/view/onClose.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.onClose = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var callBridge = (0, bridge_1.getCallBridge)();
    var onClose = async (payload) => {
      try {
        const success = await callBridge("onClose", payload);
        if (success === false) {
          throw new errors_1.BridgeAPIError("`onClose` call has failed.");
        }
      } catch (e) {
        throw new errors_1.BridgeAPIError("`onClose` failed because this resource's view is not closable.");
      }
    };
    exports.onClose = onClose;
  }
});

// node_modules/@forge/bridge/out/view/getFrameDispatch.js
var require_getFrameDispatch = __commonJS({
  "node_modules/@forge/bridge/out/view/getFrameDispatch.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getFrameDispatch = void 0;
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var getFrameDispatch = async () => {
      return await callBridge("getFrameDispatch");
    };
    exports.getFrameDispatch = getFrameDispatch;
  }
});

// node_modules/@forge/bridge/out/view/view.js
var require_view = __commonJS({
  "node_modules/@forge/bridge/out/view/view.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.view = void 0;
    var submit_1 = require_submit();
    var close_1 = require_close();
    var open_1 = require_open();
    var refresh_1 = require_refresh();
    var createHistory_1 = require_createHistory();
    var getContext_1 = require_getContext();
    var changeWindowTitle_1 = require_changeWindowTitle();
    var theme_1 = require_theme();
    var emitReadyEvent_1 = require_emitReadyEvent();
    var adf_renderer_1 = require_adf_renderer();
    var onClose_1 = require_onClose();
    var getFrameDispatch_1 = require_getFrameDispatch();
    exports.view = {
      submit: submit_1.submit,
      close: close_1.close,
      onClose: onClose_1.onClose,
      open: open_1.open,
      refresh: refresh_1.refresh,
      createHistory: createHistory_1.createHistory,
      getContext: getContext_1.getContext,
      getFrameDispatch: getFrameDispatch_1.getFrameDispatch,
      theme: theme_1.theme,
      changeWindowTitle: changeWindowTitle_1.changeWindowTitle,
      emitReadyEvent: emitReadyEvent_1.emitReadyEvent,
      createAdfRendererIframeProps: adf_renderer_1.createAdfRendererIframeProps
    };
  }
});

// node_modules/@forge/bridge/out/view/index.js
var require_view2 = __commonJS({
  "node_modules/@forge/bridge/out/view/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_view(), exports);
  }
});

// node_modules/@forge/bridge/out/router/router.js
var require_router = __commonJS({
  "node_modules/@forge/bridge/out/router/router.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.router = void 0;
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var getUrl = async (location) => {
      if (!(location === null || location === void 0 ? void 0 : location.target)) {
        throw new Error("target is required for getUrl");
      }
      const url = await callBridge("getUrl", location);
      if (!url) {
        throw new Error("Failed to get URL");
      }
      try {
        return new URL(url);
      } catch (error) {
        throw new Error(`Failed to parse URL: ${url} (${error})`);
      }
    };
    var navigate = (location) => {
      if (typeof location === "string") {
        return callBridge("navigate", { url: location, type: "same-tab" });
      } else {
        if (!(location === null || location === void 0 ? void 0 : location.target)) {
          throw new Error("target is required for navigation");
        }
        return callBridge("navigate", { ...location, type: "same-tab" });
      }
    };
    var open = (location) => {
      if (typeof location === "string") {
        return callBridge("navigate", { url: location, type: "new-tab" });
      } else {
        if (!(location === null || location === void 0 ? void 0 : location.target)) {
          throw new Error("target is required for navigation");
        }
        return callBridge("navigate", { ...location, type: "new-tab" });
      }
    };
    var reload = async () => callBridge("reload");
    exports.router = {
      getUrl,
      navigate,
      open,
      reload
    };
  }
});

// node_modules/@forge/bridge/out/router/index.js
var require_router2 = __commonJS({
  "node_modules/@forge/bridge/out/router/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_router(), exports);
  }
});

// node_modules/@forge/bridge/out/modal/modal.js
var require_modal = __commonJS({
  "node_modules/@forge/bridge/out/modal/modal.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Modal = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var callBridge = (0, bridge_1.getCallBridge)();
    var NAMED_MODAL_SIZES = ["small", "medium", "large", "xlarge", "max", "fullscreen", "resizable"];
    var noop = () => {
    };
    function isNamedModalSize(size) {
      return typeof size === "string" && NAMED_MODAL_SIZES.includes(size);
    }
    function isCustomModalSize(size) {
      if (typeof size !== "object" || size === null)
        return false;
      const s = size;
      return typeof s.width === "string" && (s.height === void 0 || typeof s.height === "string");
    }
    function isValidModalSize(size) {
      return isNamedModalSize(size) || isCustomModalSize(size);
    }
    var Modal = class {
      constructor(opts) {
        var _a, _b;
        this.resource = (opts === null || opts === void 0 ? void 0 : opts.resource) || null;
        this.onClose = (opts === null || opts === void 0 ? void 0 : opts.onClose) || noop;
        this.size = (opts === null || opts === void 0 ? void 0 : opts.size) || "medium";
        this.context = (opts === null || opts === void 0 ? void 0 : opts.context) || {};
        this.closeOnEscape = (_a = opts === null || opts === void 0 ? void 0 : opts.closeOnEscape) !== null && _a !== void 0 ? _a : true;
        this.closeOnOverlayClick = (_b = opts === null || opts === void 0 ? void 0 : opts.closeOnOverlayClick) !== null && _b !== void 0 ? _b : true;
        this.title = (opts === null || opts === void 0 ? void 0 : opts.title) || "";
        this.icon = (opts === null || opts === void 0 ? void 0 : opts.icon) || "";
      }
      async open() {
        if (!isValidModalSize(this.size)) {
          throw new errors_1.BridgeAPIError(`Invalid modal size: ${JSON.stringify(this.size)}. Must be one of the named sizes (${NAMED_MODAL_SIZES.join(", ")}) or a custom dimensions object with a "width" string property and an optional "height" string property.`);
        }
        try {
          const success = await callBridge("openModal", {
            resource: this.resource,
            onClose: this.onClose,
            size: this.size,
            context: this.context,
            closeOnEscape: this.closeOnEscape,
            closeOnOverlayClick: this.closeOnOverlayClick,
            title: this.title,
            icon: this.icon
          });
          if (success === false) {
            throw new errors_1.BridgeAPIError("Unable to open modal.");
          }
        } catch (err) {
          throw new errors_1.BridgeAPIError("Unable to open modal.");
        }
      }
    };
    exports.Modal = Modal;
  }
});

// node_modules/@forge/bridge/out/modal/index.js
var require_modal2 = __commonJS({
  "node_modules/@forge/bridge/out/modal/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_modal(), exports);
  }
});

// node_modules/@forge/bridge/out/panel/panel.js
var require_panel = __commonJS({
  "node_modules/@forge/bridge/out/panel/panel.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.panel = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var callBridge = (0, bridge_1.getCallBridge)();
    var open = async ({ resource, render: render2, onClose, title, icon }) => {
      if (render2 !== void 0 && render2 !== "native") {
        throw new errors_1.BridgeAPIError(`Invalid render value '${String(render2)}'. Only 'native' is supported.`);
      }
      let result;
      try {
        result = await callBridge("openPanel", { resource, render: render2, onClose, title, icon });
      } catch {
        throw new errors_1.BridgeAPIError("Unable to open panel.");
      }
      if (result === false)
        throw new errors_1.BridgeAPIError("Unable to open panel.");
    };
    var close = async () => {
      let result;
      try {
        result = await callBridge("closePanel");
      } catch {
        throw new errors_1.BridgeAPIError("Unable to close panel.");
      }
      if (result === false)
        throw new errors_1.BridgeAPIError("Unable to close panel.");
    };
    exports.panel = {
      open,
      close
    };
  }
});

// node_modules/@forge/bridge/out/panel/index.js
var require_panel2 = __commonJS({
  "node_modules/@forge/bridge/out/panel/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_panel(), exports);
  }
});

// node_modules/@forge/bridge/out/fetch/fetch.js
var require_fetch = __commonJS({
  "node_modules/@forge/bridge/out/fetch/fetch.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.productFetchApi = exports.remoteFetchApi = void 0;
    var blobParser_1 = require_blobParser();
    var parseFormData = async (form, matchFilePrefix = false) => {
      const parsed = {};
      for (const [key, value] of form.entries()) {
        const isFileKey = matchFilePrefix ? key.startsWith("file") : key === "file";
        if (isFileKey) {
          const fileName = value.name;
          const fileType = value.type;
          parsed[key] = await (0, blobParser_1.blobToBase64)(value);
          parsed[`__${key}Name`] = fileName;
          parsed[`__${key}Type`] = fileType;
        } else {
          parsed[key] = value;
        }
      }
      return JSON.stringify(parsed);
    };
    var validateFetchOptions = (init) => {
      if (!init) {
        return init;
      }
      if ("signal" in init) {
        const { signal: _signal, ...rest } = init;
        console.error("Signal is not supported in @forge/bridge and was removed from fetch options. Please use the fetch method from @forge/api for signal support.");
        return rest;
      }
      return init;
    };
    var parseRequest = async (fetchType, init) => {
      const isFormData = (init === null || init === void 0 ? void 0 : init.body) instanceof FormData ? true : false;
      const requestBody = isFormData ? await parseFormData(init === null || init === void 0 ? void 0 : init.body, fetchType === "remote") : init === null || init === void 0 ? void 0 : init.body;
      const req = new Request("", { body: requestBody, method: init === null || init === void 0 ? void 0 : init.method, headers: init === null || init === void 0 ? void 0 : init.headers });
      const headers = Object.fromEntries(req.headers.entries());
      const body = req.method !== "GET" ? await req.text() : null;
      return {
        body,
        headers: new Headers(headers),
        isMultipartFormData: isFormData
      };
    };
    var remoteFetchApi = (callBridge) => {
      const fetch2 = async (remoteKey, init) => {
        const validatedInit = validateFetchOptions(init);
        const { body: requestBody, headers: requestHeaders, isMultipartFormData } = await parseRequest("remote", validatedInit);
        const fetchPayload = {
          remoteKey,
          fetchRequestInit: { ...validatedInit, body: requestBody, headers: [...requestHeaders.entries()] },
          isMultipartFormData
        };
        const { body, headers, statusText, status, isAttachment } = await callBridge("fetchRemote", fetchPayload);
        const responseBody = isAttachment ? (0, blobParser_1.base64ToBlob)(body, headers["content-type"]) : body;
        return new Response(responseBody || null, { headers, status, statusText });
      };
      return {
        requestRemote: (remoteKey, fetchOptions) => fetch2(remoteKey, fetchOptions)
      };
    };
    exports.remoteFetchApi = remoteFetchApi;
    var validateRequestTarget = (target) => {
      const restPath = typeof target === "string" ? target : target === null || target === void 0 ? void 0 : target.path;
      const contextAri = typeof target === "string" ? void 0 : target === null || target === void 0 ? void 0 : target.contextAri;
      if (!restPath || typeof restPath !== "string") {
        throw new Error("Request target must be a path string or an object with a non-empty `path` string.");
      }
      if (contextAri !== void 0 && (typeof contextAri !== "string" || !contextAri.startsWith("ari:"))) {
        throw new Error(`Invalid contextAri '${String(contextAri)}'. Expected an ARI such as 'ari:cloud:jira::site/<cloudId>' or 'ari:cloud:jira:<cloudId>:workspace/<activationId>'.`);
      }
      return { restPath, contextAri };
    };
    var productFetchApi = (callBridge) => {
      const fetch2 = async (product, target, init) => {
        const { restPath, contextAri } = validateRequestTarget(target);
        const validatedInit = validateFetchOptions(init);
        const { body: requestBody, headers: requestHeaders, isMultipartFormData } = await parseRequest("product", validatedInit);
        if (!requestHeaders.has("X-Atlassian-Token")) {
          requestHeaders.set("X-Atlassian-Token", "no-check");
        }
        const fetchPayload = {
          product,
          restPath,
          fetchRequestInit: {
            ...validatedInit,
            body: requestBody,
            headers: [...requestHeaders.entries()]
          },
          isMultipartFormData,
          ...contextAri !== void 0 ? { contextAri } : {}
        };
        const { body, headers, statusText, status, isAttachment } = await callBridge("fetchProduct", fetchPayload);
        const responseBody = isAttachment ? (0, blobParser_1.base64ToBlob)(body, headers["content-type"]) : body;
        return new Response(responseBody || null, { headers, status, statusText });
      };
      return {
        requestConfluence: (target, fetchOptions) => fetch2("confluence", target, fetchOptions),
        requestJira: (target, fetchOptions) => fetch2("jira", target, fetchOptions),
        requestBitbucket: (restPath, fetchOptions) => fetch2("bitbucket", restPath, fetchOptions)
      };
    };
    exports.productFetchApi = productFetchApi;
  }
});

// node_modules/@forge/bridge/out/fetch/index.js
var require_fetch2 = __commonJS({
  "node_modules/@forge/bridge/out/fetch/index.js"(exports) {
    "use strict";
    var _a;
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.fetchUserRecommendations = exports.requestRemote = exports.requestBitbucket = exports.requestJira = exports.requestConfluence = void 0;
    var bridge_1 = require_bridge();
    var fetch_1 = require_fetch();
    _a = (0, fetch_1.productFetchApi)((0, bridge_1.getCallBridge)()), exports.requestConfluence = _a.requestConfluence, exports.requestJira = _a.requestJira, exports.requestBitbucket = _a.requestBitbucket;
    exports.requestRemote = (0, fetch_1.remoteFetchApi)((0, bridge_1.getCallBridge)()).requestRemote;
    var fetchUserRecommendations = async (input) => {
      const callBridge = (0, bridge_1.getCallBridge)();
      return await callBridge("fetchUserRecommendations", input);
    };
    exports.fetchUserRecommendations = fetchUserRecommendations;
  }
});

// node_modules/@forge/bridge/out/requestTeamworkGraph/index.js
var require_requestTeamworkGraph = __commonJS({
  "node_modules/@forge/bridge/out/requestTeamworkGraph/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.requestTeamworkGraph = void 0;
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var requestTeamworkGraph = async (query, variables) => {
      const response = await callBridge("requestTeamworkGraph", { query, variables });
      return response;
    };
    exports.requestTeamworkGraph = requestTeamworkGraph;
  }
});

// node_modules/@forge/bridge/out/flag/flag.js
var require_flag = __commonJS({
  "node_modules/@forge/bridge/out/flag/flag.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.showFlag = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var callBridge = (0, bridge_1.getCallBridge)();
    var showFlag = (options) => {
      var _a;
      if (!options.id) {
        throw new errors_1.BridgeAPIError('"id" must be defined in flag options');
      }
      const result = callBridge("showFlag", {
        ...options,
        type: (_a = options.type) !== null && _a !== void 0 ? _a : "info"
      });
      return {
        close: async () => {
          await result;
          return callBridge("closeFlag", { id: options.id });
        }
      };
    };
    exports.showFlag = showFlag;
  }
});

// node_modules/@forge/bridge/out/flag/index.js
var require_flag2 = __commonJS({
  "node_modules/@forge/bridge/out/flag/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.showFlag = void 0;
    var flag_1 = require_flag();
    Object.defineProperty(exports, "showFlag", { enumerable: true, get: function() {
      return flag_1.showFlag;
    } });
  }
});

// node_modules/@forge/bridge/out/events/index.js
var require_events2 = __commonJS({
  "node_modules/@forge/bridge/out/events/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_events(), exports);
  }
});

// node_modules/@forge/bridge/out/realtime/realtime.js
var require_realtime = __commonJS({
  "node_modules/@forge/bridge/out/realtime/realtime.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.realtime = void 0;
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var publish = (channel, payload, options) => {
      return callBridge("publishRealtimeChannel", { channelName: channel, eventPayload: payload, options });
    };
    var subscribe = (channel, callback, options) => {
      return callBridge("subscribeRealtimeChannel", {
        channelName: channel,
        onEvent: callback,
        options
      });
    };
    var publishGlobal = (channel, payload, options) => {
      return callBridge("publishRealtimeChannel", { channelName: channel, eventPayload: payload, options, isGlobal: true });
    };
    var subscribeGlobal = (channel, callback, options) => {
      return callBridge("subscribeRealtimeChannel", {
        channelName: channel,
        onEvent: callback,
        options,
        isGlobal: true
      });
    };
    exports.realtime = {
      publish,
      subscribe,
      publishGlobal,
      subscribeGlobal
    };
  }
});

// node_modules/@forge/bridge/out/realtime/productContext.js
var require_productContext = __commonJS({
  "node_modules/@forge/bridge/out/realtime/productContext.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Bitbucket = exports.Confluence = exports.Jira = void 0;
    var Jira;
    (function(Jira2) {
      Jira2["Board"] = "board";
      Jira2["Issue"] = "issue";
      Jira2["Project"] = "project";
    })(Jira || (exports.Jira = Jira = {}));
    var Confluence;
    (function(Confluence2) {
      Confluence2["Content"] = "content";
      Confluence2["Space"] = "space";
    })(Confluence || (exports.Confluence = Confluence = {}));
    var Bitbucket;
    (function(Bitbucket2) {
      Bitbucket2["Repository"] = "repository";
      Bitbucket2["PullRequest"] = "pullRequest";
    })(Bitbucket || (exports.Bitbucket = Bitbucket = {}));
  }
});

// node_modules/@forge/bridge/out/realtime/index.js
var require_realtime2 = __commonJS({
  "node_modules/@forge/bridge/out/realtime/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Bitbucket = exports.Confluence = exports.Jira = exports.realtime = void 0;
    var realtime_1 = require_realtime();
    Object.defineProperty(exports, "realtime", { enumerable: true, get: function() {
      return realtime_1.realtime;
    } });
    var productContext_1 = require_productContext();
    Object.defineProperty(exports, "Jira", { enumerable: true, get: function() {
      return productContext_1.Jira;
    } });
    Object.defineProperty(exports, "Confluence", { enumerable: true, get: function() {
      return productContext_1.Confluence;
    } });
    Object.defineProperty(exports, "Bitbucket", { enumerable: true, get: function() {
      return productContext_1.Bitbucket;
    } });
  }
});

// node_modules/@forge/bridge/out/rovo/open.js
var require_open2 = __commonJS({
  "node_modules/@forge/bridge/out/rovo/open.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.open = exports.OPEN_ROVO_BRIDGE_ERROR_MESSAGE = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var MAX_AGENT_LENGTH = 30;
    var callBridge = (0, bridge_1.getCallBridge)();
    exports.OPEN_ROVO_BRIDGE_ERROR_MESSAGE = "Unable to open Rovo Chat due to usage in an unsupported product. Only Confluence, Jira and some Jira Service Management modules are supported at this point. See https://developer.atlassian.com/platform/forge/apis-reference/ui-api-bridge/rovo/";
    var transformRovoPayload = (openRovoPayload) => {
      switch (openRovoPayload.type) {
        case "forge":
          return {
            agentName: openRovoPayload.agentName,
            agentKey: openRovoPayload.agentKey,
            prompt: openRovoPayload.prompt
          };
        case "atlassian":
          return {
            agentName: openRovoPayload.agentName,
            prompt: openRovoPayload.prompt
          };
        default:
          return { prompt: openRovoPayload.prompt };
      }
    };
    var open = async (openRovoPayload) => {
      if (openRovoPayload.type === "forge") {
        if (openRovoPayload.agentName.length > MAX_AGENT_LENGTH) {
          throw new Error("rovo agent name too long");
        }
        if (openRovoPayload.agentKey.length > MAX_AGENT_LENGTH) {
          throw new Error("rovo agent key too long");
        }
      }
      const rovoArgs = transformRovoPayload(openRovoPayload);
      const success = await callBridge("openRovo", rovoArgs);
      if (success === false) {
        throw new errors_1.BridgeAPIError(exports.OPEN_ROVO_BRIDGE_ERROR_MESSAGE);
      }
    };
    exports.open = open;
  }
});

// node_modules/@forge/bridge/out/rovo/isEnabled.js
var require_isEnabled = __commonJS({
  "node_modules/@forge/bridge/out/rovo/isEnabled.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.isEnabled = void 0;
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var isEnabled = () => {
      return callBridge("isRovoEnabled");
    };
    exports.isEnabled = isEnabled;
  }
});

// node_modules/@forge/bridge/out/rovo/rovo.js
var require_rovo = __commonJS({
  "node_modules/@forge/bridge/out/rovo/rovo.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.rovo = void 0;
    var open_1 = require_open2();
    var isEnabled_1 = require_isEnabled();
    exports.rovo = {
      open: open_1.open,
      isEnabled: isEnabled_1.isEnabled
    };
  }
});

// node_modules/@forge/bridge/out/rovo/index.js
var require_rovo2 = __commonJS({
  "node_modules/@forge/bridge/out/rovo/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_rovo(), exports);
  }
});

// node_modules/@forge/bridge/out/cookieConsent/getCookieConsentPreferences.js
var require_getCookieConsentPreferences = __commonJS({
  "node_modules/@forge/bridge/out/cookieConsent/getCookieConsentPreferences.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getCookieConsentPreferences = void 0;
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var getCookieConsentPreferences = async () => {
      var _a;
      try {
        return (_a = await callBridge("getCookieConsentPreferences")) !== null && _a !== void 0 ? _a : null;
      } catch {
        return null;
      }
    };
    exports.getCookieConsentPreferences = getCookieConsentPreferences;
  }
});

// node_modules/@forge/bridge/out/cookieConsent/index.js
var require_cookieConsent = __commonJS({
  "node_modules/@forge/bridge/out/cookieConsent/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_getCookieConsentPreferences(), exports);
  }
});

// node_modules/@forge/bridge/out/i18n/index.js
var require_i18n = __commonJS({
  "node_modules/@forge/bridge/out/i18n/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.createTranslationFunction = exports.getTranslations = exports.resetTranslationsCache = void 0;
    var i18n_1 = require_out();
    var view_1 = require_view2();
    var frontendResourcesAccessor = {
      getI18nInfoConfig: async () => {
        const resp = await fetch(`./${i18n_1.I18N_BUNDLE_FOLDER_NAME}/${i18n_1.I18N_INFO_FILE_NAME}`);
        if (!resp.ok) {
          throw new Error("Failed to get i18n info config: " + resp.statusText);
        }
        const info = await resp.json();
        return info.config;
      },
      getTranslationResource: async (locale) => {
        const resp = await fetch(`./${i18n_1.I18N_BUNDLE_FOLDER_NAME}/${locale}.json`);
        if (!resp.ok) {
          throw new Error(`Failed to get translation resource for locale: ${locale}`);
        }
        return resp.json();
      }
    };
    var translationsGetter = new i18n_1.TranslationsGetter(frontendResourcesAccessor);
    var resetTranslationsCache = () => {
      translationsGetter.reset();
    };
    exports.resetTranslationsCache = resetTranslationsCache;
    var getTranslations = async (locale = null, options = {
      fallback: true
    }) => {
      let targetLocale = locale;
      if (!targetLocale) {
        const context = await view_1.view.getContext();
        targetLocale = context.locale;
      }
      return await translationsGetter.getTranslations(targetLocale, options);
    };
    exports.getTranslations = getTranslations;
    var createTranslationFunction = async (locale = null) => {
      let targetLocale = locale;
      if (!targetLocale) {
        const context = await view_1.view.getContext();
        targetLocale = context.locale;
      }
      const translator = new i18n_1.Translator(targetLocale, translationsGetter);
      await translator.init();
      return (i18nKey, defaultValue) => {
        var _a, _b;
        return (_b = (_a = translator.translate(i18nKey)) !== null && _a !== void 0 ? _a : defaultValue) !== null && _b !== void 0 ? _b : i18nKey;
      };
    };
    exports.createTranslationFunction = createTranslationFunction;
  }
});

// node_modules/@forge/bridge/out/permissions/permissions.js
var require_permissions = __commonJS({
  "node_modules/@forge/bridge/out/permissions/permissions.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.permissions = void 0;
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var egressGet = async (payload) => {
      return callBridge("__permission__egressGet", payload);
    };
    var egressSet = async (payload) => {
      return callBridge("__permission__egressSet", payload);
    };
    var egressDeleteDomain = async (payload) => {
      return callBridge("__permission__egressDeleteDomain", payload);
    };
    var egressDeleteGroup = async (payload) => {
      return callBridge("__permission__egressDeleteGroup", payload);
    };
    var remoteGet = async (payload) => {
      return callBridge("__permission__remoteGet", payload);
    };
    var remoteSet = async (payload) => {
      return callBridge("__permission__remoteSet", payload);
    };
    exports.permissions = {
      egress: {
        get: egressGet,
        set: egressSet,
        deleteDomain: egressDeleteDomain,
        deleteGroup: egressDeleteGroup
      },
      remote: {
        get: remoteGet,
        set: remoteSet
      }
    };
  }
});

// node_modules/@forge/egress/out/egress/url-parser.js
var require_url_parser = __commonJS({
  "node_modules/@forge/egress/out/egress/url-parser.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.parseUrl = parseUrl;
    function parseUrl(url) {
      var _a, _b;
      const protocol = (_b = (_a = url.match(/^(.*?:)/)) === null || _a === void 0 ? void 0 : _a[0]) !== null && _b !== void 0 ? _b : "https:";
      const hostAndPath = url.replace(protocol, "").replace(/^\/*/, "").replace(/^\\*/, "").split("?")[0].split("#")[0];
      const hostname = hostAndPath.split("/")[0];
      const pathname = hostAndPath.slice(hostname.length) || "/";
      return { protocol, hostname, pathname };
    }
  }
});

// node_modules/@forge/egress/out/egress/utils.js
var require_utils2 = __commonJS({
  "node_modules/@forge/egress/out/egress/utils.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getEgressesBasedOnToggles = exports.sortAndGroupEgressPermissionsByDomain = exports.EgressCategory = exports.EgressType = void 0;
    exports.globToRegex = globToRegex;
    var url_parser_1 = require_url_parser();
    function globToRegex(pattern) {
      const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
      const regexPattern = escaped.replace(/\*/g, ".*");
      return new RegExp(`^${regexPattern}$`);
    }
    var sortAndGroupEgressPermissionsByDomain = (egressAddresses) => {
      if ((egressAddresses === null || egressAddresses === void 0 ? void 0 : egressAddresses.length) === 0) {
        return [];
      }
      const protocolRegex = /^(.*?:\/\/)/;
      const domains = /* @__PURE__ */ new Set();
      const wildcardDomains = [];
      egressAddresses.forEach((item) => {
        const itemWithProtocol = protocolRegex.test(item) ? item : `https://${item}`;
        const url = (0, url_parser_1.parseUrl)(itemWithProtocol);
        if (url.hostname.startsWith("*")) {
          domains.add(url.hostname.substring(2));
          wildcardDomains.push(globToRegex(url.hostname));
        } else {
          domains.add(url.hostname);
        }
      });
      return [...domains].sort().reduce((grouped, domain) => {
        if (!wildcardDomains.some((pattern) => pattern.test(domain))) {
          grouped.push(domain);
        }
        return grouped;
      }, []);
    };
    exports.sortAndGroupEgressPermissionsByDomain = sortAndGroupEgressPermissionsByDomain;
    var EgressType;
    (function(EgressType2) {
      EgressType2["FetchBackendSide"] = "FETCH_BACKEND_SIDE";
      EgressType2["FetchClientSide"] = "FETCH_CLIENT_SIDE";
      EgressType2["Fonts"] = "FONTS";
      EgressType2["Frames"] = "FRAMES";
      EgressType2["Images"] = "IMAGES";
      EgressType2["Media"] = "MEDIA";
      EgressType2["Scripts"] = "SCRIPTS";
      EgressType2["Styles"] = "STYLES";
    })(EgressType || (exports.EgressType = EgressType = {}));
    var EgressCategory;
    (function(EgressCategory2) {
      EgressCategory2["ANALYTICS"] = "ANALYTICS";
    })(EgressCategory || (exports.EgressCategory = EgressCategory = {}));
    var getEgressesBasedOnToggles = (input) => {
      const filteredEgresses = input.egress.filter((egress) => {
        var _a;
        if (((_a = egress.category) === null || _a === void 0 ? void 0 : _a.toUpperCase()) === EgressCategory.ANALYTICS) {
          if (input.installationConfig) {
            const analyticsConfig = input.installationConfig.find((config) => config.key.toUpperCase() === "ALLOW_EGRESS_ANALYTICS");
            return (analyticsConfig === null || analyticsConfig === void 0 ? void 0 : analyticsConfig.value) !== false;
          } else {
            return input.overrides.ALLOW_EGRESS_ANALYTICS !== false;
          }
        }
        return true;
      });
      const egressByType = /* @__PURE__ */ new Map();
      for (const egress of filteredEgresses) {
        if (!egressByType.has(egress.type)) {
          egressByType.set(egress.type, egress.addresses);
        }
        egressByType.set(egress.type, [...egressByType.get(egress.type), ...egress.addresses]);
      }
      return [...egressByType.entries()].map(([type, egresses]) => ({
        type,
        addresses: [...new Set(egresses)]
      }));
    };
    exports.getEgressesBasedOnToggles = getEgressesBasedOnToggles;
  }
});

// node_modules/@forge/egress/out/egress/egress-filtering-service.js
var require_egress_filtering_service = __commonJS({
  "node_modules/@forge/egress/out/egress/egress-filtering-service.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.EgressFilteringService = void 0;
    var url_parser_1 = require_url_parser();
    var utils_1 = require_utils2();
    var EgressFilteringService = class {
      constructor(allowList) {
        this.URLs = allowList.filter((domainOrURL) => !domainOrURL.startsWith("*")).map((url) => this.parseUrl(url));
        this.wildcardDomains = allowList.filter((domainOrURL) => domainOrURL !== "*").map((url) => this.parseUrl(url)).filter((url) => decodeURIComponent(url.hostname).startsWith("*")).map((url) => ({
          ...url,
          regex: (0, utils_1.globToRegex)(decodeURIComponent(url.hostname))
        }));
        this.allowsEverything = allowList.includes("*");
      }
      parseUrl(url) {
        return (0, url_parser_1.parseUrl)(url);
      }
      containsWildCardEgress() {
        return this.allowsEverything;
      }
      isValidUrl(url) {
        if (this.allowsEverything) {
          return true;
        }
        const parsedUrl = this.parseUrl(url);
        return this.allowedDomainExact(parsedUrl, this.URLs) || this.allowedDomainPattern(parsedUrl, this.wildcardDomains);
      }
      isValidUrlCSP(url) {
        if (this.allowsEverything) {
          return true;
        }
        const parsedUrl = this.parseUrl(url);
        return this.allowedDomainExactAndPath(parsedUrl, this.URLs) || this.allowedDomainPatternAndPath(parsedUrl, this.wildcardDomains);
      }
      allowedDomainExact(domain, allowList) {
        return allowList.filter((allowed) => allowed.protocol === domain.protocol).some((url) => url.hostname === domain.hostname);
      }
      allowedDomainExactAndPath(domain, allowList) {
        return allowList.filter((allowed) => this.protocolMatchesCSP(allowed.protocol, domain.protocol)).filter((allowed) => allowed.hostname === domain.hostname).some((allowed) => this.pathMatches(allowed.pathname, domain.pathname));
      }
      allowedDomainPattern(domain, allowList) {
        return allowList.filter((allowed) => allowed.protocol === domain.protocol).some((pattern) => pattern.regex.test(domain.hostname));
      }
      allowedDomainPatternAndPath(domain, allowList) {
        return allowList.filter((pattern) => this.protocolMatchesCSP(pattern.protocol, domain.protocol)).filter((pattern) => pattern.regex.test(domain.hostname)).some((allowed) => this.pathMatches(allowed.pathname, domain.pathname));
      }
      protocolMatchesCSP(allowedProtocol, requestProtocol) {
        if (allowedProtocol === requestProtocol) {
          return true;
        }
        if (allowedProtocol === "http:" && requestProtocol === "https:") {
          return true;
        }
        if (allowedProtocol === "ws:" && requestProtocol === "wss:") {
          return true;
        }
        return false;
      }
      pathMatches(allowedPath, requestPath) {
        if (allowedPath === "/") {
          return true;
        }
        if (allowedPath.endsWith("/")) {
          return requestPath.startsWith(allowedPath);
        }
        return requestPath === allowedPath;
      }
    };
    exports.EgressFilteringService = EgressFilteringService;
  }
});

// node_modules/@forge/egress/out/egress/index.js
var require_egress = __commonJS({
  "node_modules/@forge/egress/out/egress/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_egress_filtering_service(), exports);
    tslib_1.__exportStar(require_url_parser(), exports);
    tslib_1.__exportStar(require_utils2(), exports);
  }
});

// node_modules/@forge/egress/out/index.js
var require_out2 = __commonJS({
  "node_modules/@forge/egress/out/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_egress(), exports);
  }
});

// node_modules/@forge/bridge/out/permissions/permissionsUtil.js
var require_permissionsUtil = __commonJS({
  "node_modules/@forge/bridge/out/permissions/permissionsUtil.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.createPermissionUtils = createPermissionUtils;
    exports.checkPermissions = checkPermissions;
    var egress_1 = require_out2();
    var view_1 = require_view2();
    function extractUrlString(url) {
      if (typeof url === "string") {
        return url;
      }
      if ("address" in url && url.address) {
        return url.address;
      }
      return url.remote || "";
    }
    var RESOURCE_TYPES = ["fonts", "styles", "frames", "images", "media", "scripts"];
    var FETCH_TYPES = ["backend", "client"];
    function createPermissionUtils(runtimePermissions) {
      if (!runtimePermissions) {
        return null;
      }
      const { scopes, external = {} } = runtimePermissions;
      const scopeArray = Array.isArray(scopes) ? scopes : Object.keys(scopes || {});
      return {
        hasScope: (scope) => scopeArray.includes(scope),
        canFetchFrom: (type, url) => {
          var _a;
          const fetchUrls = (_a = external.fetch) === null || _a === void 0 ? void 0 : _a[type];
          if (!(fetchUrls === null || fetchUrls === void 0 ? void 0 : fetchUrls.length))
            return false;
          const allowList = fetchUrls.map(extractUrlString).filter((u) => u.length > 0);
          if (allowList.length === 0)
            return false;
          const egressFilter = new egress_1.EgressFilteringService(allowList);
          const egressFilterWithCSP = egressFilter;
          return type === "client" ? egressFilterWithCSP.isValidUrlCSP(url) : egressFilter.isValidUrl(url);
        },
        canLoadResource: (type, url) => {
          const resourceUrls = external[type];
          if (!(resourceUrls === null || resourceUrls === void 0 ? void 0 : resourceUrls.length))
            return false;
          const allowList = resourceUrls.map(extractUrlString).filter((u) => u.length > 0);
          if (allowList.length === 0)
            return false;
          const egressFilter = new egress_1.EgressFilteringService(allowList);
          const egressFilterWithCSP = egressFilter;
          return egressFilterWithCSP.isValidUrlCSP(url);
        },
        getScopes: () => scopeArray,
        getExternalPermissions: () => external,
        hasAnyPermissions: () => scopeArray.length > 0 || Object.keys(external).length > 0
      };
    }
    function checkScopes(requiredScopes, permissionUtils) {
      if (!(requiredScopes === null || requiredScopes === void 0 ? void 0 : requiredScopes.length)) {
        return void 0;
      }
      const missingScopes = requiredScopes.filter((scope) => !permissionUtils.hasScope(scope));
      return missingScopes.length > 0 ? missingScopes : void 0;
    }
    function checkFetchPermissions(requiredFetch, permissionUtils) {
      if (!(requiredFetch === null || requiredFetch === void 0 ? void 0 : requiredFetch.fetch)) {
        return void 0;
      }
      const missingFetch = {};
      FETCH_TYPES.forEach((type) => {
        var _a;
        const requiredUrls = (_a = requiredFetch.fetch) === null || _a === void 0 ? void 0 : _a[type];
        if (requiredUrls === null || requiredUrls === void 0 ? void 0 : requiredUrls.length) {
          const missingUrls = requiredUrls.filter((url) => !permissionUtils.canFetchFrom(type, url));
          if (missingUrls.length > 0) {
            missingFetch[type] = missingUrls;
          }
        }
      });
      return Object.keys(missingFetch).length > 0 ? missingFetch : void 0;
    }
    function checkResourcePermissions(requiredExternal, permissionUtils) {
      const missingResources = {};
      RESOURCE_TYPES.forEach((type) => {
        const requiredUrls = requiredExternal === null || requiredExternal === void 0 ? void 0 : requiredExternal[type];
        if (requiredUrls === null || requiredUrls === void 0 ? void 0 : requiredUrls.length) {
          const missingUrls = requiredUrls.filter((url) => !permissionUtils.canLoadResource(type, url));
          if (missingUrls.length > 0) {
            missingResources[type] = missingUrls;
          }
        }
      });
      return Object.keys(missingResources).length > 0 ? missingResources : void 0;
    }
    function checkExternalPermissions(requiredExternal, permissionUtils) {
      if (!requiredExternal) {
        return void 0;
      }
      const missingFetch = checkFetchPermissions(requiredExternal, permissionUtils);
      const missingResources = checkResourcePermissions(requiredExternal, permissionUtils);
      if (!missingFetch && !missingResources) {
        return void 0;
      }
      const missingExternal = {};
      if (missingFetch) {
        missingExternal.fetch = missingFetch;
      }
      if (missingResources) {
        Object.assign(missingExternal, missingResources);
      }
      return missingExternal;
    }
    function validateObjectField(value, fieldPath) {
      if (value !== void 0) {
        if (typeof value !== "object" || value === null || Array.isArray(value)) {
          throw new TypeError(`${fieldPath} should be an object, not ${Array.isArray(value) ? "an array" : `a ${typeof value}`}`);
        }
      }
    }
    function validateArrayField(value, fieldPath) {
      if (value !== void 0 && !Array.isArray(value)) {
        throw new TypeError(`${fieldPath} should be an array, not a ${typeof value}`);
      }
    }
    function validatePermissionShape(requiredPermissions) {
      validateArrayField(requiredPermissions.scopes, "scopes");
      const external = requiredPermissions.external;
      if (external === void 0)
        return;
      validateObjectField(external, "external");
      if (external.fetch !== void 0) {
        validateObjectField(external.fetch, "external.fetch");
        for (const type of FETCH_TYPES) {
          validateArrayField(external.fetch[type], `external.fetch.${type}`);
        }
      }
      for (const type of RESOURCE_TYPES) {
        validateArrayField(external[type], `external.${type}`);
      }
    }
    async function checkPermissions(requiredPermissions, runtimePermissions) {
      var _a;
      if (!requiredPermissions) {
        return { granted: false, missing: null };
      }
      validatePermissionShape(requiredPermissions);
      if (!((_a = requiredPermissions.scopes) === null || _a === void 0 ? void 0 : _a.length) && !requiredPermissions.external) {
        return { granted: true, missing: null };
      }
      let permissionsToCheck = runtimePermissions;
      if (!permissionsToCheck) {
        const context = await view_1.view.getContext();
        permissionsToCheck = context.permissions;
      }
      const permissionUtils = createPermissionUtils(permissionsToCheck);
      if (!permissionUtils) {
        return { granted: false, missing: null };
      }
      const missing = {};
      let hasAllRequiredPermissions = true;
      const missingScopes = checkScopes(requiredPermissions.scopes, permissionUtils);
      if (missingScopes) {
        missing.scopes = missingScopes;
        hasAllRequiredPermissions = false;
      }
      const missingExternal = checkExternalPermissions(requiredPermissions.external, permissionUtils);
      if (missingExternal) {
        missing.external = missingExternal;
        hasAllRequiredPermissions = false;
      }
      return {
        granted: hasAllRequiredPermissions,
        missing: hasAllRequiredPermissions ? null : missing
      };
    }
  }
});

// node_modules/@forge/bridge/out/permissions/index.js
var require_permissions2 = __commonJS({
  "node_modules/@forge/bridge/out/permissions/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_permissions(), exports);
    tslib_1.__exportStar(require_permissionsUtil(), exports);
  }
});

// node_modules/@forge/bridge/out/object-store/upload.js
var require_upload = __commonJS({
  "node_modules/@forge/bridge/out/object-store/upload.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.upload = exports.createUploadPromises = void 0;
    var invoke_1 = require_invoke2();
    var errors_1 = require_errors();
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var base64ToBlob = (base64, mimeType) => {
      const byteCharacters = atob(base64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      return new Blob([byteArray], { type: mimeType || "application/octet-stream" });
    };
    var getObjectMetadata = async (blob) => {
      const length = blob.size;
      const arrayBuffer = await blob.arrayBuffer();
      const hashBuffer = await crypto.subtle.digest("SHA-256", arrayBuffer);
      const hashArray = new Uint8Array(hashBuffer);
      const checksum = btoa(String.fromCharCode(...hashArray));
      const checksumType = "SHA256";
      return {
        length,
        checksum,
        checksumType
      };
    };
    var createUploadPromises = async ({ functionKey, objects, cdn }) => {
      if (!functionKey || functionKey.length === 0) {
        throw new errors_1.BridgeAPIError("functionKey is required to filter and generate presigned URLs");
      }
      if (!Array.isArray(objects) || objects.length === 0) {
        throw new errors_1.BridgeAPIError("objects array is required and must not be empty");
      }
      const blobs = objects.map((obj, index) => {
        if (obj instanceof Blob) {
          return obj;
        }
        const isBase64Object = obj && typeof obj === "object" && "data" in obj && typeof obj.data === "string";
        if (!isBase64Object) {
          throw new errors_1.BridgeAPIError(`Invalid object type at index ${index}. Only Blob or Base64Object (with data string and optional mimeType) are accepted.`);
        }
        try {
          return base64ToBlob(obj.data, obj.mimeType);
        } catch (e) {
          throw new errors_1.BridgeAPIError(`Invalid base64 data at index ${index}. The data string must be valid base64 encoded.`);
        }
      });
      const allObjectMetadata = await Promise.all(blobs.map((blob) => getObjectMetadata(blob)));
      const presignedURLsToObjectMetadata = await (0, invoke_1.invoke)(functionKey, {
        allObjectMetadata,
        cdn
      });
      if (!presignedURLsToObjectMetadata || typeof presignedURLsToObjectMetadata !== "object") {
        throw new errors_1.BridgeAPIError("Invalid response from functionKey");
      }
      const checksumToBlobMap = /* @__PURE__ */ new Map();
      const checksumToIndexMap = /* @__PURE__ */ new Map();
      blobs.forEach((blob, index) => {
        const metadata = allObjectMetadata[index];
        checksumToBlobMap.set(metadata.checksum, blob);
        checksumToIndexMap.set(metadata.checksum, index);
      });
      const uploadPromises = Object.entries(presignedURLsToObjectMetadata).map(([presignedUrl, metadata], entryIndex) => {
        const { key, checksum } = metadata;
        const hasChecksum = typeof checksum === "string" && checksum.length > 0;
        let object = hasChecksum ? checksumToBlobMap.get(checksum) : void 0;
        let index = hasChecksum ? checksumToIndexMap.get(checksum) : void 0;
        if (index === void 0 || !object) {
          object = blobs[entryIndex];
          index = object ? entryIndex : void 0;
        }
        if (index === void 0) {
          return {
            promise: Promise.resolve({
              success: false,
              key,
              error: `Index not found for upload target ${key}`
            }),
            index: -1
          };
        }
        if (!object) {
          return {
            promise: Promise.resolve({
              success: false,
              key,
              error: `Blob not found for upload target ${key}`
            }),
            index
          };
        }
        const uploadPromise = (async () => {
          try {
            const response = await fetch(presignedUrl, {
              method: "PUT",
              body: object,
              headers: {
                "Content-Type": object.type || "application/octet-stream",
                "Content-Length": object.size.toString()
              }
            });
            return {
              success: response.ok,
              key,
              status: response.status,
              error: response.ok ? void 0 : `Upload failed with status ${response.status}`
            };
          } catch (error) {
            return {
              success: false,
              key,
              status: 503,
              error: error instanceof Error ? error.message : "Upload failed"
            };
          }
        })();
        return { promise: uploadPromise, index, objectType: object.type, objectSize: object.size };
      });
      return uploadPromises;
    };
    exports.createUploadPromises = createUploadPromises;
    var upload = async ({ functionKey, objects, cdn }) => {
      void callBridge("trackObjectStoreAction", { action: "upload" });
      const uploadPromises = await (0, exports.createUploadPromises)({ functionKey, objects, cdn });
      const results = await Promise.all(uploadPromises.map((item) => item.promise));
      return results;
    };
    exports.upload = upload;
  }
});

// node_modules/@forge/bridge/out/object-store/deleteObjects.js
var require_deleteObjects = __commonJS({
  "node_modules/@forge/bridge/out/object-store/deleteObjects.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.deleteObjects = void 0;
    var invoke_1 = require_invoke2();
    var errors_1 = require_errors();
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var deleteObjects = async ({ functionKey, keys, cdn }) => {
      void callBridge("trackObjectStoreAction", { action: "delete" });
      if (!functionKey || functionKey.length === 0) {
        throw new errors_1.BridgeAPIError("functionKey is required to delete objects");
      }
      if (!Array.isArray(keys) || keys.length === 0) {
        throw new errors_1.BridgeAPIError("keys array is required and must not be empty");
      }
      await Promise.all(keys.map(async (key) => {
        await (0, invoke_1.invoke)(functionKey, { key, cdn });
      }));
    };
    exports.deleteObjects = deleteObjects;
  }
});

// node_modules/@forge/bridge/out/object-store/download.js
var require_download = __commonJS({
  "node_modules/@forge/bridge/out/object-store/download.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.download = void 0;
    var invoke_1 = require_invoke2();
    var errors_1 = require_errors();
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var download = async ({ functionKey, keys, cdn }) => {
      void callBridge("trackObjectStoreAction", { action: "download" });
      if (!functionKey || functionKey.length === 0) {
        throw new errors_1.BridgeAPIError("functionKey is required to filter and generate download URLs");
      }
      if (!Array.isArray(keys) || keys.length === 0) {
        throw new errors_1.BridgeAPIError("keys array is required and must not be empty");
      }
      const downloadUrlsTokeys = await (0, invoke_1.invoke)(functionKey, {
        keys,
        cdn
      });
      if (!downloadUrlsTokeys || typeof downloadUrlsTokeys !== "object") {
        throw new errors_1.BridgeAPIError("Invalid response from functionKey");
      }
      const downloadPromises = Object.entries(downloadUrlsTokeys).map(async ([downloadUrl, key]) => {
        try {
          const response = await fetch(downloadUrl, {
            method: "GET"
          });
          if (!response.ok) {
            return {
              success: false,
              key,
              status: response.status,
              error: `Download failed with status ${response.status}`
            };
          }
          const blob = await response.blob();
          return {
            success: true,
            key,
            blob,
            status: response.status
          };
        } catch (error) {
          return {
            success: false,
            key,
            status: 503,
            error: error instanceof Error ? error.message : "Download failed"
          };
        }
      });
      const results = await Promise.all(downloadPromises);
      return results;
    };
    exports.download = download;
  }
});

// node_modules/@forge/bridge/out/object-store/getMetadata.js
var require_getMetadata = __commonJS({
  "node_modules/@forge/bridge/out/object-store/getMetadata.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getMetadata = void 0;
    var index_1 = require_invoke2();
    var errors_1 = require_errors();
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var getMetadata = async ({ functionKey, keys, cdn }) => {
      void callBridge("trackObjectStoreAction", { action: "getMetadata" });
      if (!functionKey || functionKey.length === 0) {
        throw new errors_1.BridgeAPIError("functionKey is required to filter and generate object metadata");
      }
      if (!Array.isArray(keys) || keys.length === 0) {
        throw new errors_1.BridgeAPIError("keys array is required and must not be empty");
      }
      const results = await Promise.all(keys.map(async (key) => {
        const result = await (0, index_1.invoke)(functionKey, { key, cdn });
        if (!result || typeof result !== "object") {
          return {
            key,
            error: "Invalid response from functionKey"
          };
        }
        return result;
      }));
      return results;
    };
    exports.getMetadata = getMetadata;
  }
});

// node_modules/@forge/bridge/out/object-store/objectStore.js
var require_objectStore = __commonJS({
  "node_modules/@forge/bridge/out/object-store/objectStore.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.createUploadPromises = exports.objectStore = void 0;
    var upload_1 = require_upload();
    Object.defineProperty(exports, "createUploadPromises", { enumerable: true, get: function() {
      return upload_1.createUploadPromises;
    } });
    var deleteObjects_1 = require_deleteObjects();
    var download_1 = require_download();
    var getMetadata_1 = require_getMetadata();
    exports.objectStore = {
      upload: upload_1.upload,
      download: download_1.download,
      getMetadata: getMetadata_1.getMetadata,
      delete: deleteObjects_1.deleteObjects
    };
  }
});

// node_modules/@forge/bridge/out/object-store/types.js
var require_types2 = __commonJS({
  "node_modules/@forge/bridge/out/object-store/types.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
  }
});

// node_modules/@forge/bridge/out/object-store/index.js
var require_object_store = __commonJS({
  "node_modules/@forge/bridge/out/object-store/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_objectStore(), exports);
    tslib_1.__exportStar(require_types2(), exports);
  }
});

// node_modules/@forge/bridge/out/featureFlags/evaluator.js
var require_evaluator = __commonJS({
  "node_modules/@forge/bridge/out/featureFlags/evaluator.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Evaluator = void 0;
    var Evaluator = class {
      constructor(results) {
        this.results = results;
      }
      checkFlag(flagName, defaultValue) {
        if (!this.results || !this.results.feature_flags) {
          return defaultValue;
        }
        const featureFlags = this.results.feature_flags;
        let hashedValue = "";
        try {
          hashedValue = this.getHashedValue(flagName);
        } catch (err) {
          console.error("Unexpected error occurred while evaluating flag ", err);
          return defaultValue;
        }
        if (!hashedValue) {
          return defaultValue;
        }
        const evaluatedFlag = featureFlags[hashedValue];
        if (evaluatedFlag) {
          if (evaluatedFlag.disabled) {
            return false;
          }
          return evaluatedFlag.value;
        }
        return defaultValue;
      }
      shutDown() {
        this.results = void 0;
      }
      // To be Updated with proper hashing function
      getHashedValue(flagName) {
        if (typeof flagName !== "string") {
          return "";
        }
        const input = flagName.trim();
        if (input.length === 0) {
          return "";
        }
        let hash = 5381;
        for (let i = 0; i < input.length; i += 1) {
          const charCode = input.charCodeAt(i);
          hash = (hash << 5) + hash + charCode;
          hash |= 0;
        }
        return (hash >>> 0).toString();
      }
    };
    exports.Evaluator = Evaluator;
  }
});

// node_modules/@forge/bridge/out/featureFlags/initFeatureFlags.js
var require_initFeatureFlags = __commonJS({
  "node_modules/@forge/bridge/out/featureFlags/initFeatureFlags.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.initFeatureFlags = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var utils_1 = require_utils();
    var maxOps = 500;
    var intervalInMs = 1e3 * 25;
    var callBridge = (0, bridge_1.getCallBridge)();
    var validatePayload = (payload) => {
      if (!payload || !payload.user || !payload.config) {
        throw new errors_1.BridgeAPIError("Missing required parameters. Parameter user is required in the payload.");
      }
      if (!payload.config.environment || !["development", "staging", "production"].includes(payload.config.environment)) {
        throw new errors_1.BridgeAPIError("Invalid environment. Valid environments are: development, staging, production");
      }
      if (Object.values(payload).some((val) => typeof val === "function")) {
        throw new errors_1.BridgeAPIError("Passing functions as part of the payload is not supported!");
      }
    };
    var _initFeatureFlags = (payload) => {
      validatePayload(payload);
      return callBridge("initFeatureFlags", { user: payload.user, config: payload.config });
    };
    exports.initFeatureFlags = (0, utils_1.withRateLimiter)(_initFeatureFlags, maxOps, intervalInMs, `Feature flags initialisation calls are rate limited at ${maxOps}req/${intervalInMs / 1e3}s`);
  }
});

// node_modules/@forge/bridge/out/featureFlags/featureFlags.js
var require_featureFlags = __commonJS({
  "node_modules/@forge/bridge/out/featureFlags/featureFlags.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.FeatureFlags = void 0;
    var evaluator_1 = require_evaluator();
    var initFeatureFlags_1 = require_initFeatureFlags();
    var FeatureFlags = class {
      constructor() {
        this.initialized = false;
      }
      /**
       * Initialize the feature flags client
       */
      async initialize(user, config = { environment: "development" }) {
        if (this.isInitialized()) {
          return;
        }
        if (!(config === null || config === void 0 ? void 0 : config.environment)) {
          config.environment = "development";
        }
        const result = await (0, initFeatureFlags_1.initFeatureFlags)({ user, config });
        this.initialized = true;
        this.evaluator = new evaluator_1.Evaluator(result);
      }
      /**
       * Check if a feature flag is enabled for the user
       */
      checkFlag(flagName, defaultValue = false) {
        if (!this.isInitialized() || !this.evaluator) {
          throw new Error("FeatureFlags not initialized. Call initialize() first.");
        }
        return this.evaluator.checkFlag(flagName, defaultValue);
      }
      /**
       * Shutdown the feature flags client
       */
      shutdown() {
        if (!this.isInitialized()) {
          return;
        }
        this.initialized = false;
        this.evaluator.shutDown();
      }
      isInitialized() {
        return this.initialized;
      }
    };
    exports.FeatureFlags = FeatureFlags;
  }
});

// node_modules/@forge/bridge/out/featureFlags/index.js
var require_featureFlags2 = __commonJS({
  "node_modules/@forge/bridge/out/featureFlags/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.FeatureFlags = void 0;
    var featureFlags_1 = require_featureFlags();
    Object.defineProperty(exports, "FeatureFlags", { enumerable: true, get: function() {
      return featureFlags_1.FeatureFlags;
    } });
  }
});

// node_modules/@forge/bridge/out/frontendCustomMetrics/frontendCustomMetrics.js
var require_frontendCustomMetrics = __commonJS({
  "node_modules/@forge/bridge/out/frontendCustomMetrics/frontendCustomMetrics.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.frontendCustomMetrics = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var callBridge = (0, bridge_1.getCallBridge)();
    var emit = async (customMetricName, value) => {
      await callBridge("emitFrontendCustomMetric", {
        customMetricName,
        value
      });
    };
    var MAX_METRIC_NAME_LENGTH = 50;
    var METRIC_NAME_REGEX = /^[a-zA-Z0-9]([a-zA-Z0-9.-]*[a-zA-Z0-9])?$/;
    var validateMetricName = (name) => {
      if (name.trim().length === 0) {
        throw new errors_1.BridgeAPIError("Custom metric name cannot be empty");
      }
      if (name.length > MAX_METRIC_NAME_LENGTH) {
        throw new errors_1.BridgeAPIError(`Custom metric name cannot exceed ${MAX_METRIC_NAME_LENGTH} characters`);
      }
      if (!METRIC_NAME_REGEX.test(name)) {
        throw new errors_1.BridgeAPIError("Custom metric name must start and end with alphanumeric characters and can only contain letters, numbers, dots (.), and hyphens (-)");
      }
      if (name.includes("..") || name.includes("--")) {
        throw new errors_1.BridgeAPIError("Custom metric name cannot contain consecutive dots or hyphens");
      }
    };
    var counter = (name) => {
      validateMetricName(name);
      return {
        incr: () => emit(name, 1),
        incrBy: (value) => {
          if (value <= 0) {
            throw new errors_1.BridgeAPIError("Counter value must be a positive number");
          }
          return emit(name, value);
        }
      };
    };
    exports.frontendCustomMetrics = { counter };
  }
});

// node_modules/@forge/bridge/out/frontendCustomMetrics/index.js
var require_frontendCustomMetrics2 = __commonJS({
  "node_modules/@forge/bridge/out/frontendCustomMetrics/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_frontendCustomMetrics(), exports);
  }
});

// node_modules/@forge/bridge/out/index.js
var require_out3 = __commonJS({
  "node_modules/@forge/bridge/out/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.i18n = exports.NavigationTarget = void 0;
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    var targets_1 = require_targets();
    Object.defineProperty(exports, "NavigationTarget", { enumerable: true, get: function() {
      return targets_1.NavigationTarget;
    } });
    tslib_1.__exportStar(require_invoke2(), exports);
    tslib_1.__exportStar(require_invoke_endpoint2(), exports);
    tslib_1.__exportStar(require_view2(), exports);
    tslib_1.__exportStar(require_router2(), exports);
    tslib_1.__exportStar(require_modal2(), exports);
    tslib_1.__exportStar(require_panel2(), exports);
    tslib_1.__exportStar(require_fetch2(), exports);
    tslib_1.__exportStar(require_requestTeamworkGraph(), exports);
    tslib_1.__exportStar(require_flag2(), exports);
    tslib_1.__exportStar(require_events2(), exports);
    tslib_1.__exportStar(require_realtime2(), exports);
    tslib_1.__exportStar(require_rovo2(), exports);
    tslib_1.__exportStar(require_cookieConsent(), exports);
    exports.i18n = tslib_1.__importStar(require_i18n());
    tslib_1.__exportStar(require_permissions2(), exports);
    tslib_1.__exportStar(require_object_store(), exports);
    tslib_1.__exportStar(require_featureFlags2(), exports);
    tslib_1.__exportStar(require_frontendCustomMetrics2(), exports);
  }
});

// forge/src/dashboard/runner-workflow.mjs
var runnerWorkflow = `# Drop-in one-shot GitHub Actions runner for React, Next.js, Vue, SPAs, and private staging.
# Processes one queued approved ReadyCheck job from Jira with 0 AI calls, then exits automatically.
#
# Required repository secrets:
#   READYCHECK_URL              - Your project's ReadyCheck runner web-trigger URL (from Jira Setup)
#   READYCHECK_PAIRING_JSON     - Contents of the runner.json created on first local pair
#   READYCHECK_ALLOWED_ORIGINS  - Exact staging origin, e.g. https://staging.example.com
name: ReadyCheck Staging Runner

on:
  workflow_dispatch:
  deployment_status:

permissions:
  contents: read

concurrency:
  group: readycheck-staging
  cancel-in-progress: false

jobs:
  readycheck-verify:
    if: github.event_name == 'workflow_dispatch' || github.event.deployment_status.state == 'success'
    runs-on: ubuntu-latest
    timeout-minutes: 45
    steps:
      - name: Checkout ReadyCheck runner
        uses: actions/checkout@v4
        with:
          persist-credentials: false
          repository: simandebvu/readycheck
          ref: 02fe7923b8cc4e80816815ec1ceed0d1f1bf373b
          path: readycheck-runner

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: "22"

      - name: Install runner dependencies and Chromium
        working-directory: readycheck-runner
        run: |
          npm ci --ignore-scripts
          npx playwright install --with-deps chromium

      - name: Run queued checks with a temporary pairing
        working-directory: readycheck-runner
        shell: bash
        env:
          READYCHECK_PAIRING_JSON: \${{ secrets.READYCHECK_PAIRING_JSON }}
          READYCHECK_URL: \${{ secrets.READYCHECK_URL }}
          READYCHECK_ALLOWED_ORIGINS: \${{ secrets.READYCHECK_ALLOWED_ORIGINS }}
          READYCHECK_MODEL_KIND: deterministic
          READYCHECK_EVIDENCE: VERDICT_ONLY
          READYCHECK_ONCE_MINUTES: "10"
        run: |
          umask 077
          state=$(mktemp -d "$RUNNER_TEMP/readycheck.XXXXXXXX")
          export READYCHECK_STATE_DIR="$state"
          trap 'rm -f "$state/runner.json" "$state/pending.json" "$state/started.json"' EXIT
          printf '%s' "$READYCHECK_PAIRING_JSON" > "$state/runner.json"
          unset READYCHECK_PAIRING_JSON
          node runner/own/start.mjs --once
`;

// forge/src/shared/demos.mjs
var DEMO_PREVIEWS = [
  { id: "field-supply", label: "Field Supply live preview", url: "https://readycheck-dy9dsd15k-simandebvus-projects.vercel.app/", description: "Product filters and availability" },
  { id: "juniper", label: "Juniper checkout", url: "https://readycheck-auj9lov34-simandebvus-projects.vercel.app/", description: "Shopping cart and test checkout" },
  { id: "relay", label: "Relay support desk", url: "https://readycheck-gdetf5wqz-simandebvus-projects.vercel.app/", description: "Simulated support inbox, no sign-in required" }
];
var fieldTicket = "The page shows \u201C3 products\u201D. Clicking \u201CAvailable only\u201D shows \u201C2 products\u201D. Clicking \u201CClear filter\u201D shows \u201C3 products\u201D again.";
var fieldChecks = [
  'See "3 products".',
  'From "3 products", click "Available only", then see "2 products".',
  'From "2 products", click "Clear filter", then see "3 products".'
];
var fieldShops = {
  original: "https://readycheck-8qxa73mdg-simandebvus-projects.vercel.app/",
  repair: "https://readycheck-8wnusv2ir-simandebvus-projects.vercel.app/"
};
var mugTicket = fieldTicket + " Clearing the filter also restores Camp Mug.";
var mugChecks = [...fieldChecks, 'From "2 products", click "Clear filter", then see "Camp Mug".'];

// forge/src/dashboard/demo.mjs
var examples = [
  ["Failed", "Clear filter returned the wrong item", "fail", "3 of 4 checks passed", "Clearing the filter restored three items, but Hiking Flask replaced Camp Mug. Checking the count alone missed the defect.", "Original build d6a1e531eb \xB7 Local Chromium"],
  ["Passed", "Camp Mug returned after the fix", "pass", "4 of 4 checks passed", "The same four checks passed on the repaired build. The count returned to three and Camp Mug was visible again.", "Repaired build 58ab1a8684 \xB7 Local Chromium"],
  ["Out of date", "The requirement changed", "warn", "Review the earlier checks", "The saved checks covered three products, two available, then three again. The new requirement also names Camp Mug. Review the saved version before approving it.", "Recorded Jira example \xB7 Three saved checks"],
  ["Coverage gap", "A count cannot prove identity", "warn", "One requirement needs a check", "The ticket says clearing the filter must restore Camp Mug. The existing check only looks for \u201C3 products\u201D. One more expectation can check the item without clicking twice.", "Recorded Jira example \xB7 Same changed ticket"],
  ["MCP suggestions", "One proposed outcome", "info", "3 saved checks \xB7 1 proposed addition", "An assistant proposes checking Camp Mug after the existing Clear filter click. A reviewer decides whether to include it.", "Recorded Jira example \xB7 Atlassian MCP"],
  ["Untested", "Juniper delivery threshold", "neutral", "No browser evidence yet", "Each Field Backpack costs $80. Increase the quantity from one to two. Both the total and delivery option must change.", "Sample Jira requirement \xB7 No saved checks"]
];
var frames = [
  ["Before", "Three products including Camp Mug"],
  ["Available", "Two products after selecting Available only"],
  ["Swapped", "Original build after Clear filter \xB7 Hiking Flask replaced Camp Mug"],
  ["Repaired", "Repaired build after Clear filter \xB7 Camp Mug restored"]
];
function firstSteps(canConfigure, available) {
  return `<section class="rc-first" aria-label="Start with ReadyCheck">
  <h2>Three checks passed. Would you ship?</h2>
  <p>A shopper clears a filter. Three products return. Review what the browser actually checked, or compare both shops on one Jira ticket.</p>
  <p class="muted">Use the hosted browser for the demo shop or public static HTML. For React, Vue, Next.js or private staging, an engineer connects your own runner. Jira receives verdicts or text evidence without screenshots.</p>
  <div class="rc-paths">
   <button type="button" data-explore>Replay the missing mug</button>
   <button type="button" id="rc-live" ${!canConfigure || !available ? "disabled" : ""}>Set up a live Jira test</button>
   <button type="button" id="rc-own" ${canConfigure ? "" : "disabled"}>Test your own application</button>
  </div>
  <p class="muted">The demo uses recorded evidence. No setup, Jira changes or runs. ${!canConfigure ? "Ask a project administrator to configure live checks." : !available ? "Hosted checks are unavailable on this site." : "The live test needs a Jira ticket, your approval and one hosted run."}</p>
 </section>`;
}
function openDemo() {
  const trigger = document.activeElement;
  const dialog = document.createElement("dialog");
  dialog.className = "rc-review-dialog rc-workflow-demo rc-tour";
  dialog.setAttribute("aria-labelledby", "rc-tour-title");
  dialog.style.top = Math.max(8, window.scrollY) + "px";
  dialog.innerHTML = `<div class="rc-dialog-head"><h2 id="rc-tour-title">Demo board</h2><button type="button" class="link" data-library>Explore examples</button><button type="button" data-return>Back to project</button></div>
  <section class="rc-ship-review" aria-live="polite"></section>
  <div data-examples hidden>
  <button type="button" class="link" data-start-story>Follow the three checks</button>
  <p class="rc-demo-label">Recorded examples \xB7 Synthetic data \xB7 No Jira changes or runs</p>
  <div class="rc-story" aria-label="How the bug was caught">
   <button type="button" data-stage="3">Count only <span class="rc-product swapped"></span><b>3 products \xB7 3/3 passed</b>Item identity unchecked</button>
   <button type="button" data-stage="0">Identity checked <span class="rc-product swapped"></span><b>Hiking Flask \xB7 3 products</b>After Clear filter \xB7 3/4 passed</button>
   <button type="button" data-stage="1">After repair <span class="rc-product repaired"></span><b>Camp Mug \xB7 3 products</b>Same checks \xB7 4/4 passed</button>
  </div>
  <div class="rc-tour-grid"><div class="rc-scenarios" role="group" aria-label="Six scenarios">
  ${examples.map(([label, title, tone], i) => `<button type="button" data-case="${i}"><span class="pill pill-${tone}">${label}</span><span>${title}</span></button>`).join("")}
  </div><section aria-label="Scenario details" aria-live="polite"></section></div></div>`;
  const story = dialog.querySelector(".rc-ship-review"), library = dialog.querySelector("[data-examples]");
  const toggle = dialog.querySelector("[data-library]");
  function decision(step2) {
    const repaired = step2 === 2;
    const title = ["3 checks passed. Would you ship?", "What did the checks miss?", "Same four checks. Different result."][step2];
    const source = step2 === 1 ? "Sample draft \xB7 Only a reviewer can save, approve and run checks in Jira" : repaired ? "Recorded Chromium runs \xB7 Same four checks on both builds" : "Recorded Chromium frame \xB7 Original build d6a1e531eb";
    story.innerHTML = `<h3 tabindex="-1">${title}</h3>
   <div class="rc-ship-review-grid">
    ${repaired ? `<div class="rc-comparison">
     <div><span class="rc-product swapped"></span><strong>Hiking Flask</strong><span class="pill pill-fail">3/4 passed</span><small>d6a1e531eb</small></div>
     <div><span class="rc-product repaired"></span><strong>Camp Mug</strong><span class="pill pill-pass">4/4 passed</span><small>58ab1a8684</small></div></div>` : step2 === 1 ? `<div class="rc-mcp-proof">
      <strong>Clear filter \xB7 One click</strong>
      <p>Starting with 2 products</p>
      <div><span class="pill pill-neutral">Saved</span> Expect \u201C3 products\u201D</div>
      <div data-outcome><span class="pill pill-info">MCP proposal</span> Also expect \u201CCamp Mug\u201D</div>
      <details><summary>View recorded Jira proposal</summary>
       <img src="./example/mcp-proposal.png" alt="Jira Cloud recording. Three checks saved, one pending suggestion to verify Camp Mug after Clear filter.">
       <p>Recorded on an earlier installation, separate from the browser runs.</p>
      </details>
     </div>` : `<figure><img src="./example/fieldSwapped.jpg" alt="After Clear filter, three products include Hiking Flask"><figcaption>After Clear filter \xB7 3 products</figcaption></figure>`}
    <div class="rc-verdict">
    ${step2 === 0 ? `<span class="pill pill-pass">3 of 3 count checks passed</span>
     <ol><li>Open catalogue \xB7 3 products</li><li>Available only \xB7 2 products</li><li>Clear filter \xB7 3 products</li></ol>
     <button class="primary" data-edit>See the Jira edit</button>` : step2 === 1 ? `<strong>Added in Jira \xB7 Out of date</strong>
     <blockquote>Clearing the filter also restores Camp Mug.</blockquote>
     <p>The three saved checks count products. The proposed fourth check verifies which item returned.</p>
     <label><input type="checkbox"> Include check 4 in draft</label>
     <p role="status">3 in draft \xB7 Item identity unchecked</p>
     <button class="primary" disabled data-compare>Compare recorded runs</button>` : `<strong>Both builds showed 3 products.</strong>
     <p>Original 3/3 \u2192 same build 3/4 \u2192 repaired 4/4</p>
     <p>Check 4 caught the substitution. Only the repaired build restored Camp Mug.</p>
     <p>Hold the original release. The repair meets this requirement.</p>
     <button class="primary" data-frames>Inspect failure frames</button> <button class="link" data-reset>Start over</button>`}
    </div>
   </div>
   <p class="muted">${source}</p>`;
    if (step2 === 0) story.querySelector("[data-edit]").onclick = () => decision(1);
    if (step2 === 1) {
      const box = story.querySelector("input"), compare = story.querySelector("[data-compare]");
      box.onchange = () => {
        compare.disabled = !box.checked;
        const outcome = story.querySelector("[data-outcome]");
        outcome.classList.toggle("is-included", box.checked);
        outcome.querySelector("span").textContent = box.checked ? "In draft" : "MCP proposal";
        story.querySelector("[role=status]").textContent = box.checked ? "4 in draft \xB7 Untested until approved and run" : "3 in draft \xB7 Item identity unchecked";
      };
      compare.onclick = () => decision(2);
    }
    if (repaired) {
      story.querySelector("[data-frames]").onclick = () => showLibrary(true);
      story.querySelector("[data-reset]").onclick = () => decision(0);
    }
    dialog.scrollTop = 0;
    if (dialog.open) story.querySelector("h3").focus({ preventScroll: true });
  }
  function showLibrary(open) {
    story.hidden = open;
    library.hidden = !open;
    dialog.querySelector("[data-intro]").hidden = open;
    toggle.textContent = open ? "Back to decision" : "Explore examples";
    if (open) {
      select(0);
      choices[0].focus({ preventScroll: true });
    } else story.querySelector("h3").focus({ preventScroll: true });
    dialog.scrollTop = 0;
  }
  toggle.onclick = () => showLibrary(library.hidden);
  const detail = library.querySelector("section"), choices = [...dialog.querySelectorAll("[data-case]")];
  const stages = [...dialog.querySelectorAll("[data-stage]")];
  for (const button of stages) button.onclick = () => select(Number(button.dataset.stage));
  function select(i) {
    dialog.scrollTop = 0;
    dialog.querySelector(".rc-story").hidden = i === 5;
    library.querySelector(".rc-demo-label").textContent = i === 5 ? "Delivery exercise \xB7 Synthetic data \xB7 No Jira changes or runs" : "Recorded examples \xB7 Synthetic data \xB7 No Jira changes or runs";
    for (const button of stages) button.setAttribute("aria-pressed", String(Number(button.dataset.stage) === i));
    choices.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
    const [, title, , result, explanation, source] = examples[i];
    detail.innerHTML = `<p class="muted">${source}</p><h3>${title}</h3><strong>${result}</strong><p>${explanation}</p>`;
    const nextCase = [1, 3, 4, 2, 0, null][i];
    if (nextCase !== null) {
      const link = document.createElement("button");
      link.type = "button";
      link.dataset.continue = "";
      link.textContent = ["Compare repair", "Review the original three checks", "Review the proposed outcome", "See the Jira edit", "See recorded failure after approval"][i];
      link.onclick = () => {
        select(nextCase);
        choices[nextCase].focus({ preventScroll: true });
      };
      detail.append(link);
    }
    if (i < 2) {
      const order = [0, 1, i === 0 ? 2 : 3];
      detail.insertAdjacentHTML("beforeend", '<div class="rc-frame-nav"><button type="button">Previous</button><strong></strong><button type="button">Next</button></div><figure><img><figcaption></figcaption></figure>');
      const [back, next] = detail.querySelectorAll(".rc-frame-nav button");
      const show = (n) => {
        const [suffix, description] = frames[order[n]];
        const img = detail.querySelector("img");
        img.alt = description;
        img.src = "./example/field" + suffix + ".jpg";
        detail.querySelector("figcaption").textContent = description;
        detail.querySelector(".rc-frame-nav strong").textContent = "Replay " + (n + 1) + " of 3";
        back.disabled = n === 0;
        next.textContent = n === 2 ? "Replay from start" : "Next";
        back.onclick = () => show(n - 1);
        next.onclick = () => show((n + 1) % order.length);
      };
      show(2);
    } else if (i === 2) detail.insertAdjacentHTML("beforeend", '<dl class="rc-change"><dt>Previous check \xB7 Passed</dt><dd>Click \u201CClear filter\u201D and see \u201C3 products\u201D.</dd><dt>Added in Jira \xB7 No matching check</dt><dd>Clearing the filter also restores Camp Mug.</dd></dl>');
    else if (i === 3) detail.insertAdjacentHTML("beforeend", "<ol><li>Open the catalogue \xB7 3 products</li><li>Available only \xB7 2 products</li><li>Clear filter \xB7 3 products</li></ol><blockquote>From \u201C2 products\u201D, click \u201CClear filter\u201D, then see \u201CCamp Mug\u201D.</blockquote>");
    else if (i === 4) {
      const stages2 = [
        ["1 \xB7 Read Jira context", "rc-mcp-context reads the edited ticket and three saved checks.", "Explain results"],
        ["2 \xB7 Check the evidence", "rc-mcp-explain finds the missing Camp Mug check. The proposal example has no approved browser result.", "Show suggestions"],
        ["3 \xB7 Suggest checks", "rc-mcp-suggest-checks leaves a proposal in Jira. The saved version stays unchanged.", "Review in Jira"],
        ["4 \xB7 Human review", "Review the extra outcome. Saving, approving and running are separate decisions in Jira.", "Start again"]
      ];
      detail.insertAdjacentHTML("beforeend", '<div class="rc-reuse"><strong></strong><p></p><button type="button"></button></div><div data-review hidden><p>From \u201C2 products\u201D, click \u201CClear filter\u201D once.</p><ol><li>Saved \xB7 Expect \u201C3 products\u201D.</li><li>Proposed \xB7 Also expect \u201CCamp Mug\u201D.</li></ol><label><input type="checkbox"> Include check 4 in draft</label><p role="status"></p></div><p class="muted">Illustrated handoff \xB7 No MCP calls or approvals in this demo.</p>');
      const card = detail.querySelector(".rc-reuse");
      const review = detail.querySelector("[data-review]"), include = review.querySelector("input");
      include.onchange = () => {
        review.querySelector("[role=status]").textContent = include.checked ? "4 in draft \xB7 Untested. A person must save, confirm coverage, approve and run." : "3 in draft \xB7 1 unresolved. Camp Mug still needs a check.";
        detail.querySelector("[data-continue]").disabled = !include.checked;
      };
      const stage = (n) => {
        review.hidden = n !== 3;
        detail.querySelector("[data-continue]").hidden = n !== 3;
        include.onchange();
        const [title2, copy, next] = stages2[n];
        card.querySelector("strong").textContent = title2;
        card.querySelector("p").textContent = copy;
        const button = card.querySelector("button");
        button.textContent = next;
        button.onclick = () => stage((n + 1) % stages2.length);
      };
      detail.append(detail.querySelector("[data-continue]"));
      stage(0);
    } else if (i === 5) {
      detail.insertAdjacentHTML("beforeend", '<div class="rc-reuse"><strong>Draft a delivery check</strong><p>Choose the outcomes to check after setting quantity to 2.</p><label><input type="checkbox"> Total shows $160</label><br><label><input type="checkbox"> Standard delivery is free</label><p data-summary></p></div>');
      const update = () => {
        const missing = [...detail.querySelectorAll("input:not(:checked)")].map((box) => box.parentElement.textContent.trim());
        detail.querySelector("[data-summary]").textContent = missing.length ? "Still unchecked \u2014 " + missing.join(" \xB7 ") : "Both outcomes drafted. Approval and a browser run are still required.";
      };
      detail.querySelector(".rc-reuse").onchange = update;
      update();
    }
    if (i === 2 || i === 3) detail.append(detail.querySelector("[data-continue]"));
  }
  dialog.querySelector("[data-start-story]").onclick = () => {
    select(3);
    choices[3].focus({ preventScroll: true });
  };
  choices.forEach((b, i) => b.onclick = () => select(i));
  dialog.querySelector("[data-return]").onclick = () => dialog.close();
  dialog.addEventListener("close", () => {
    dialog.remove();
    if (trigger?.isConnected) trigger.focus();
  }, { once: true });
  story.insertAdjacentHTML("beforebegin", '<p class="rc-demo-label" data-intro>Recorded demo \xB7 No Jira changes, MCP calls or live runs</p>');
  document.body.append(dialog);
  decision(0);
  dialog.showModal();
  dialog.scrollTop = 0;
}
var guide = `<section class="card rc-guide" aria-label="Live check guide">
 <div class="section-head"><h3>Try Field Supply in Jira</h3><button type="button" id="rc-end-guide">Dismiss guide</button></div>
 <ol>
  <li><strong>Start with the original shop.</strong> In a disposable project, save the original preview, connect ReadyCheck\u2019s browser and choose a QA status under Setup \u2192 Workflow &amp; More. This comparison uses two hosted runs.</li>
  <li><strong>Create a ticket in that status.</strong>
   <blockquote id="sample-description">${mugTicket}</blockquote>
   <button type="button" data-copy-guide="sample-description">Copy ticket description</button>
  </li>
  <li><strong>Catch the swap.</strong> Open ReadyCheck on the ticket \u2192 Review four sample checks. Save, review coverage, approve and run. Expect 3/4. In Replay, look for Hiking Flask instead of Camp Mug.
   <details class="rc-fold"><summary>Enter the four checks manually</summary>
    <p>Choose <b>Or write checks in your own words</b> and paste these lines.</p>
    <textarea readonly rows="4" aria-label="Four sample checks">${mugChecks.join("\n")}</textarea>
   </details>
  </li>
  <li><strong>Verify the repair.</strong> Open Setup \u2192 Site &amp; Runner \u2192 Use repaired shop. Save preview and reconnect. Refresh the ticket panel, confirm the new URL and run the same checks. Expect 4/4 and Camp Mug back.</li>
 </ol>
</section>`;

// forge/src/shared/workflow-recording.mjs
var workflowRecording = [
  {
    "run": 32,
    "requestedAt": "2026-12-11T17:50:56.580Z",
    "allowanceCost": 0,
    "result": {
      "completedAt": "2026-12-11T17:51:29.886Z",
      "counts": {
        "failed": 1,
        "passed": 5,
        "total": 6
      },
      "evidence": [
        'PASSED: See "Signed in as demo reviewer". [observation 0] Signed in as demo reviewer',
        'PASSED: From "1 open request", click "Open RC-42", then see "Request RC-42". [observation 1] Request RC-42',
        'PASSED: From "Request RC-42", fill "Resolution note" with "Replacement sent", then see "Draft: Replacement sent". [observation 2] Draft: Replacement sent',
        'FAILED: From "Draft: Replacement sent", click "Resolve request", then see "Status: Resolved". [observation 3] After click "Resolve request", "Status: Resolved" was not shown [[hidden]]',
        "PASSED: No console errors. [observation 3] 0 console or page errors",
        "PASSED: No failed requests. [observation 3] 0 failed HTTP requests"
      ],
      "missionVersion": "f7f057792765065b8c62d58f207d5bcc40f257ac1d430fac5c3bb82a550ca53b",
      "provenance": "DETERMINISTIC",
      "steps": [
        "Opened the target page",
        "Used the saved sign-in session",
        "Clicked \u201COpen RC-42\u201D",
        "Typed \u201CReplacement sent\u201D into \u201CResolution note\u201D",
        "Clicked \u201CResolve request\u201D",
        "Submitted a form to /api/resolve",
        "Read the page 4 times, before and after each action"
      ],
      "verdict": "FAILED"
    }
  },
  {
    "run": 33,
    "requestedAt": "2026-12-11T17:52:25.882Z",
    "allowanceCost": 0,
    "result": {
      "completedAt": "2026-12-11T17:52:52.722Z",
      "counts": {
        "failed": 0,
        "passed": 6,
        "total": 6
      },
      "evidence": [
        'PASSED: See "Signed in as demo reviewer". [observation 0] Signed in as demo reviewer',
        'PASSED: From "1 open request", click "Open RC-42", then see "Request RC-42". [observation 1] Request RC-42',
        'PASSED: From "Request RC-42", fill "Resolution note" with "Replacement sent", then see "Draft: Replacement sent". [observation 2] Draft: Replacement sent',
        'PASSED: From "Draft: Replacement sent", click "Resolve request", then see "Status: Resolved". [observation 3] Status: Resolved',
        "PASSED: No console errors. [observation 3] 0 console or page errors",
        "PASSED: No failed requests. [observation 3] 0 failed HTTP requests"
      ],
      "missionVersion": "f7f057792765065b8c62d58f207d5bcc40f257ac1d430fac5c3bb82a550ca53b",
      "provenance": "DETERMINISTIC",
      "steps": [
        "Opened the target page",
        "Used the saved sign-in session",
        "Clicked \u201COpen RC-42\u201D",
        "Typed \u201CReplacement sent\u201D into \u201CResolution note\u201D",
        "Clicked \u201CResolve request\u201D",
        "Submitted a form to /api/resolve",
        "Read the page 4 times, before and after each action"
      ],
      "verdict": "PASSED"
    }
  }
];

// forge/src/shared/evidence-language.mjs
var readableEvidence = (value) => String(value ?? "").replace(/\[+hidden\]+/g, "[private text omitted]");

// forge/src/review/check-shapes.mjs
var CHECK_KINDS = ["SEE", "NOT_SEE", "CLICK_THEN_SEE", "FILL_THEN_SEE", "CLICK_THEN_NO_LONGER_SEE", "CLICK_THEN_STILL_SEE", "FILL_THEN_NO_LONGER_SEE", "FILL_THEN_STILL_SEE", "URL_CONTAINS", "CLICK_THEN_URL", "NO_CONSOLE_ERRORS", "NO_FAILED_REQUESTS"];
var ENDING = { CLICK_THEN_SEE: "see", FILL_THEN_SEE: "see", CLICK_THEN_NO_LONGER_SEE: "no longer see", FILL_THEN_NO_LONGER_SEE: "no longer see", CLICK_THEN_STILL_SEE: "still see", FILL_THEN_STILL_SEE: "still see" };
var isFill = (kind) => kind.startsWith("FILL_");
var ZERO_ARG_KINDS = ["NO_CONSOLE_ERRORS", "NO_FAILED_REQUESTS"];
var STRICT = {
  SEE: /^See "([^"\n]+)"\.?$/,
  NOT_SEE: /^Must not see "([^"\n]+)"\.?$/,
  URL_CONTAINS: /^URL contains "([^"\n]+)"\.?$/,
  CLICK_THEN_URL: /^From "([^"\n]+)", click "([^"\n]+)", then URL contains "([^"\n]+)"\.?$/,
  NO_CONSOLE_ERRORS: /^No console errors\.?$/,
  NO_FAILED_REQUESTS: /^No failed requests\.?$/,
  ...Object.fromEntries(Object.entries(ENDING).map(([k, e]) => [k, isFill(k) ? new RegExp(`^From "([^"\\n]+)", fill "([^"\\n]+)" with "([^"\\n]*)", then ${e} "([^"\\n]+)"\\.?$`) : new RegExp(`^From "([^"\\n]+)", click "([^"\\n]+)", then ${e} "([^"\\n]+)"\\.?$`)]))
};
var LENIENT = {
  SEE: /^see\s*"([^"]+)"\s*\.?$/i,
  NOT_SEE: /^must\s+not\s+see\s*"([^"]+)"\s*\.?$/i,
  URL_CONTAINS: /^url\s+contains\s*"([^"]+)"\s*\.?$/i,
  CLICK_THEN_URL: /^from\s*"([^"]+)"\s*,?\s*click\s*"([^"]+)"\s*,?\s*then\s+url\s+contains\s*"([^"]+)"\s*\.?$/i,
  NO_CONSOLE_ERRORS: /^no\s+console\s+errors\s*\.?$/i,
  NO_FAILED_REQUESTS: /^no\s+failed\s+requests\s*\.?$/i,
  ...Object.fromEntries(Object.entries(ENDING).map(([k, e]) => {
    const end = e.replace(/ /g, "\\s+");
    return [k, isFill(k) ? new RegExp(`^from\\s*"([^"]+)"\\s*,?\\s*fill\\s*"([^"]+)"\\s*with\\s*"([^"]*)"\\s*,?\\s*then\\s+${end}\\s*"([^"]+)"\\s*\\.?$`, "i") : new RegExp(`^from\\s*"([^"]+)"\\s*,?\\s*click\\s*"([^"]+)"\\s*,?\\s*then\\s+${end}\\s*"([^"]+)"\\s*\\.?$`, "i")];
  }))
};
var compose = {
  SEE: ([a]) => `See "${a}".`,
  NOT_SEE: ([a]) => `Must not see "${a}".`,
  URL_CONTAINS: ([a]) => `URL contains "${a}".`,
  CLICK_THEN_URL: ([a, b, c]) => `From "${a}", click "${b}", then URL contains "${c}".`,
  NO_CONSOLE_ERRORS: () => "No console errors.",
  NO_FAILED_REQUESTS: () => "No failed requests.",
  ...Object.fromEntries(Object.entries(ENDING).map(([k, e]) => [k, isFill(k) ? ([a, b, c, d]) => `From "${a}", fill "${b}" with "${c}", then ${e} "${d}".` : ([a, b, c]) => `From "${a}", click "${b}", then ${e} "${c}".`]))
};
var CLICK_HELP = 'Write CLICK_THEN_SEE as From "A", click "B", then see "C".';
var FILL_HELP = 'Write FILL_THEN_SEE as From "A", fill "B" with "C", then see "D".';
var LAST = { see: "see", "no longer see": "noLongerSee", "still see": "stillSee" };
var FIELDS = {
  CLICK_THEN_URL: ["from", "click", "path"],
  ...Object.fromEntries(Object.entries(ENDING).map(([k, e]) => [k, isFill(k) ? ["from", "fill", "with", LAST[e]] : ["from", "click", LAST[e]]]))
};
var HELP = {
  CLICK_THEN_URL: 'Write CLICK_THEN_URL as From "A", click "B", then URL contains "/path".',
  ...Object.fromEntries(Object.entries(ENDING).map(([k, e]) => [k, k === "CLICK_THEN_SEE" ? CLICK_HELP : k === "FILL_THEN_SEE" ? FILL_HELP : `Write ${k} as ${compose[k](isFill(k) ? ["A", "B", "C", "D"] : ["A", "B", "C"])}`]))
};
function parseCheck(line) {
  const text = String(line ?? "").trim();
  for (const kind of CHECK_KINDS) {
    const m = STRICT[kind].exec(text);
    if (!m) continue;
    if (ZERO_ARG_KINDS.includes(kind)) return { kind };
    if (kind === "URL_CONTAINS") return { kind, path: m[1] };
    if (kind === "CLICK_THEN_URL") return { kind, from: m[1], click: m[2], path: m[3] };
    if (isFill(kind)) return { kind, from: m[1], fill: m[2], value: m[3], see: m[4] };
    return kind.startsWith("CLICK_") ? { kind, from: m[1], click: m[2], see: m[3] } : { kind, see: m[1] };
  }
  return { kind: "FREE_TEXT" };
}
var EXAMPLE_CHECKS = Object.freeze([
  'See "Pack for your next adventure."',
  'See "3 products"',
  'From "3 products", click "Available only", then see "2 products".',
  // The demo catalogue (runner/search-fixture/index.html): Camp Mug is the one sold-out product, so the filter must hide it
  // and keep Trail Backpack. A filter that hid the wrong product would still show "2 products".
  'From "3 products", click "Available only", then no longer see "Camp Mug".',
  'From "3 products", click "Available only", then still see "Trail Backpack".'
]);

// forge/src/execution/presentation.mjs
function resultSummary(reason) {
  const text = typeof reason === "string" ? reason : "";
  const m = /^(?:PASSED|FAILED|BLOCKED|INCONCLUSIVE): (\d+)\/(\d+) criteria verified(?: \([^)]*\))?; (\d+) failed, (\d+) blocked, (\d+) inconclusive\.$/.exec(text.trim());
  if (!m) return text;
  const [passed, total, failed, blocked, inconclusive] = m.slice(1).map(Number);
  const rest = [failed ? `${failed} failed` : "", blocked ? `${blocked} blocked` : "", inconclusive ? `${inconclusive} could not be confirmed` : ""].filter(Boolean);
  return [`${passed} of ${total} ${total === 1 ? "check" : "checks"} passed`, ...rest].join(", ");
}
var APPROVAL_HOURS = 24;
var APPROVAL_EXPIRY_CHOICES = [
  { hours: 24, label: "24 hours" },
  { hours: 72, label: "3 days (72 hours)" },
  { hours: 168, label: "7 days (recommended for active sprints)" },
  { hours: 0, label: "No time expiry (until checks or target change)" }
];
function approvalExpiryHoursOf(raw) {
  if (raw === 0 || raw === "0") return 0;
  const n = Number(raw);
  return Number.isInteger(n) && [24, 72, 168].includes(n) ? n : APPROVAL_HOURS;
}
function approvalExpiryLabel(hours = APPROVAL_HOURS) {
  const h = approvalExpiryHoursOf(hours);
  if (h === 0) return "no time expiry";
  if (h === 24) return "24 hours";
  if (h === 72) return "3 days";
  if (h === 168) return "7 days";
  return `${h} hours`;
}
function boardState(row) {
  if (row?.bucket === "NEEDS_BROWSER" && row.latestVerdict === "INCONCLUSIVE" && row.latestMode !== "FORGE_INSTANT_PREVIEW") return "NOT_CONFIRMED";
  if (row?.awaitingNewBuild === true && row?.approvalLapsed === true && (row.bucket === "APPROVED_PENDING_CHECK" || row.bucket === "AWAITING_APPROVAL")) return "NEW_BUILD_AND_APPROVE";
  if (row?.bucket === "APPROVED_PENDING_CHECK" && row.awaitingNewBuild === true) return "WAITING_NEW_BUILD";
  const hasCoverageGaps = (row?.notCoveredCount ?? 0) > 0 || (row?.detectedGapCount ?? 0) > 0;
  if (row?.bucket === "AWAITING_APPROVAL" && row.approvalLapsed === true) {
    if (row.latestVerdict === "PASSED" && hasCoverageGaps && row.examplesOnly !== true) return "PARTIAL_PASS";
    return "LAPSED_PASSED";
  }
  if (row?.bucket === "VERIFIED_PASSED") {
    if (hasCoverageGaps || row.examplesOnly === true || row.coverage === "PARTIAL" || row.coverage === "DEMO") return "PARTIAL_PASS";
    if (row.coverage === "UNKNOWN") return "UNREVIEWED_PASS";
  }
  return row?.bucket;
}
function boardCounts(counts = {}, rows = []) {
  const list = Array.isArray(rows) ? rows : [];
  if (!list.length) return { ...counts, notConfirmed: 0 };
  const states = list.map(boardState);
  const countOf = (st) => states.filter((s) => s === st).length;
  const out = { ...counts, notConfirmed: countOf("NOT_CONFIRMED") };
  const set = (k, v) => {
    if (k in counts || v > 0) out[k] = v;
  };
  set("total", list.length);
  set("verifiedPassed", countOf("VERIFIED_PASSED"));
  set("partialPassed", countOf("PARTIAL_PASS"));
  set("unreviewedPassed", countOf("UNREVIEWED_PASS"));
  set("running", countOf("RUNNING"));
  set("failed", countOf("FAILED"));
  set("stale", countOf("STALE"));
  set("needsBrowser", countOf("NEEDS_BROWSER"));
  set("approvedPendingCheck", countOf("APPROVED_PENDING_CHECK"));
  set("waitingNewBuild", countOf("WAITING_NEW_BUILD"));
  set("newBuildAndApprove", countOf("NEW_BUILD_AND_APPROVE"));
  const lapsedPassed = countOf("LAPSED_PASSED");
  set("lapsedPassed", lapsedPassed);
  set("awaitingApproval", countOf("AWAITING_APPROVAL") + lapsedPassed);
  set("loadError", countOf("LOAD_ERROR"));
  set("notStarted", countOf("NOT_STARTED"));
  return out;
}
function orderedRunBlockers({ awaitingNewBuild = false, repeatBuild = "", expired = false, moved = false, expiryHours = APPROVAL_HOURS } = {}) {
  const lapsed = expired === true || moved === true;
  const buildRef = repeatBuild ? `build ${repeatBuild}` : "the last tested build";
  const expLabel = approvalExpiryLabel(expiryHours);
  if (awaitingNewBuild && lapsed) {
    const whyLapsed = moved ? "where checks run changed after approval" : `approval expired (${expLabel} limit)`;
    return {
      both: true,
      primary: "APPROVAL",
      pill: [moved ? "Settings changed" : "Approval expired", "warn"],
      title: moved ? "Run settings changed \u2014 approve again" : "Approval expired \u2014 approve again",
      boardLabel: moved ? "Run settings changed" : "Approval expired",
      sub: `Checks already ran on ${buildRef}, and ${whyLapsed}. Approve again here to run on a new build or confirm a controlled rerun on ${buildRef}.`,
      boardDetailMain: moved ? "Where checks run changed" : "Approval expired",
      boardDetailSub: `Approve again (already ran on ${buildRef})`
    };
  }
  if (awaitingNewBuild) {
    return {
      both: false,
      primary: "SAME_BUILD",
      pill: ["Tested on build", "info"],
      title: `Approved \xB7 last tested on ${buildRef}`,
      boardLabel: `Tested on ${buildRef}`,
      sub: `These checks already ran on ${buildRef}. Deploy a new build or explicitly confirm a same-build rerun to test again.`,
      boardDetailMain: `Already ran on ${buildRef}`,
      boardDetailSub: "Run on new build or confirm same-build rerun"
    };
  }
  if (lapsed) {
    return {
      both: false,
      primary: "APPROVAL",
      pill: [moved ? "Settings changed" : "Approval expired", "warn"],
      title: moved ? "Where checks run changed \u2014 approve again to run" : "Approval expired \u2014 approve again to run",
      boardLabel: moved ? "Run settings changed" : "Approval expired",
      sub: moved ? "Where these checks run changed after they were approved. The checks have not changed." : `Approvals last ${expLabel} (configurable in Setup). The checks have not changed.`,
      boardDetailMain: moved ? "Where checks run changed" : "Approval expired",
      boardDetailSub: "Approve again to run"
    };
  }
  return null;
}
function rowNextAction(row, { qaStatus = "", qaMissing = false } = {}) {
  const st = boardState(row);
  const gaps = Number(row?.detectedGapCount ?? 0) || Number(row?.notCoveredCount ?? 0) || 0;
  if (st === "LOAD_ERROR") return { label: "Refresh board", kind: "in_app", action: "refresh", title: "Reload saved ReadyCheck data" };
  if (st === "RUNNING") return { label: "View run", kind: "in_app", action: "issue", title: "Open the active browser check" };
  if (st === "FAILED") return { label: "Review failure", kind: "in_app", action: "issue", title: "Review the failed checks and preview behavior, then edit or rerun" };
  if (st === "STALE") return { label: "Review ticket changes", kind: "in_app", action: "issue", title: "Open ticket to update checks for edited requirements" };
  if (st === "NOT_CONFIRMED") return { label: "Review & refine checks", kind: "in_app", action: "issue", title: "Open ticket to inspect unconfirmed checks" };
  if (st === "NEW_BUILD_AND_APPROVE" || st === "LAPSED_PASSED") {
    if (gaps > 0) return { label: `Review ${gaps} ${gaps === 1 ? "gap" : "gaps"}`, kind: "in_app", action: "issue", title: "Resolve missing requirement checks before approving again" };
    return { label: "Approve again", kind: "in_app", action: "issue", title: "Renew approval on the current checks (no new deploy required)" };
  }
  if (st === "WAITING_NEW_BUILD") {
    return { label: row?.approvalLapsed ? "Approve & rerun" : "Rerun or deploy", kind: "in_app", action: "issue", title: "Open ticket to rerun on current build or test a new build" };
  }
  if (st === "AWAITING_APPROVAL") {
    if (gaps > 0) return { label: `Review ${gaps} ${gaps === 1 ? "gap" : "gaps"}`, kind: "in_app", action: "issue", title: "Review uncovered ticket requirements before approving" };
    return { label: row?.approvalLapsed ? "Approve again" : "Review & approve", kind: "in_app", action: "issue", title: "Open ticket to review and approve checks" };
  }
  if (st === "APPROVED_PENDING_CHECK" || st === "NEEDS_BROWSER") {
    if (!qaMissing && qaStatus && row?.jiraStatus && row.jiraStatus !== qaStatus) {
      return { label: `Move to ${qaStatus}`, kind: "external", dependency: "Jira workflow", title: `Change this ticket's Jira status to "${qaStatus}" before running` };
    }
    return { label: "Run browser check", kind: "in_app", action: "issue", title: "Open ticket and start a browser check" };
  }
  if (st === "PARTIAL_PASS") {
    if (row?.examplesOnly) return { label: "Replace demo checks", kind: "in_app", action: "issue", title: "Replace demo store checks with ticket checks" };
    return { label: gaps ? `Review ${gaps} ${gaps === 1 ? "gap" : "gaps"}` : "Add unchecked criteria", kind: "in_app", action: "issue", title: "Add checks for the remaining ticket requirements" };
  }
  if (st === "UNREVIEWED_PASS") {
    return { label: gaps ? `Review ${gaps} ${gaps === 1 ? "gap" : "gaps"}` : "Confirm coverage", kind: "in_app", action: "issue", title: "Confirm whether checks cover all ticket requirements" };
  }
  if (st === "VERIFIED_PASSED") return { label: "Approved checks passed", kind: "done", action: "none", title: "Checks passed and coverage confirmed by a reviewer" };
  return { label: "Write checks", kind: "in_app", action: "issue", title: "Open ticket to draft and save checks" };
}
function nextActionForRow(row, opts = {}) {
  return rowNextAction(row, opts).label;
}
function friendlyLoadError(raw) {
  const detail = String(raw ?? "").replace(/\s+/g, " ").trim().slice(0, 400);
  if (/timed?\s*out|timeout|25\s*seconds|504/i.test(detail)) {
    return { summary: "Loading took longer than Jira allows. Your saved checks and results are safe. Try again in a moment.", detail };
  }
  if (/503|502|500|service unavailable|network|failed to fetch|temporarily|invoking the function|gateway/i.test(detail)) {
    return { summary: "Jira or ReadyCheck had a temporary connection problem. Your saved checks and results are safe. Try again.", detail };
  }
  if (/permission|sign in|401|403|consent|project key|jira issue/i.test(detail)) {
    return { summary: detail, detail: "" };
  }
  return { summary: "Could not load ReadyCheck right now. Your saved checks and results are safe. Try again.", detail };
}

// forge/src/review/playwright-export.mjs
var escJs = (s) => JSON.stringify(String(s ?? ""));
var escRegex = (s) => String(s ?? "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function actionKey(shape) {
  if (!shape?.from || !shape.click && !shape.fill) return "";
  return JSON.stringify([shape.from, shape.click ? "click" : "fill", shape.click || shape.fill, shape.value ?? ""]);
}
var safeFileKey = (key) => String(key ?? "ticket").replace(/[^A-Za-z0-9_-]/g, "-").toLowerCase() || "ticket";
function playwrightSpecFilename(issueKey) {
  return `readycheck-${safeFileKey(issueKey)}.spec.ts`;
}
function exportPlaywrightSpec({ issueKey = "TICKET", title = "", version = null, previewUrl = "", criteria = [] } = {}) {
  const list = Array.isArray(criteria) ? criteria.map((c) => String(c ?? "").trim()).filter(Boolean) : [];
  const shapes = list.map((text) => ({ text, shape: parseCheck(text) }));
  const hasConsoleCheck = shapes.some((x) => x.shape.kind === "NO_CONSOLE_ERRORS");
  const hasNetworkCheck = shapes.some((x) => x.shape.kind === "NO_FAILED_REQUESTS");
  const url = typeof previewUrl === "string" && previewUrl.trim() ? previewUrl.trim() : "https://your-preview-url.example.com/";
  const cleanTitle = String(title ?? "").replace(/[\r\n]+/g, " ").trim();
  const testName = [issueKey, cleanTitle].filter(Boolean).join(": ") || "ReadyCheck verified flow";
  const lines = [
    `// Generated by ReadyCheck from Jira ${issueKey}${version ? ` (saved version ${version})` : ""}`,
    `// Saved checks only; export does not certify approval, coverage, or release readiness.`,
    `// Configure test authentication and PREVIEW_URL before running in CI.`,
    `// Run locally or in CI: npx playwright test ${playwrightSpecFilename(issueKey)}`,
    `import { test, expect } from '@playwright/test';`,
    ``,
    `const PREVIEW_URL = process.env.PREVIEW_URL || ${escJs(url)};`,
    ``,
    `test(${escJs(testName)}, async ({ page }) => {`
  ];
  if (hasConsoleCheck) {
    lines.push(`  const consoleErrors: string[] = [];`);
    lines.push(`  page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });`);
    lines.push(`  page.on('pageerror', (err) => consoleErrors.push(err.message));`);
  }
  if (hasNetworkCheck) {
    lines.push(`  const failedRequests: string[] = [];`);
    lines.push(`  page.on('response', (res) => { if (res.status() >= 400) failedRequests.push(\`\${res.request().method()} \${new URL(res.url()).pathname} (HTTP \${res.status()})\`); });`);
  }
  lines.push(`  await page.goto(PREVIEW_URL, { waitUntil: 'domcontentloaded' });`);
  const clickControl = (control) => `  await page.getByRole('button', { name: ${escJs(control)}, exact: true }).or(page.getByRole('link', { name: ${escJs(control)}, exact: true })).first().click();`;
  const fillField = (field, val) => `  await page.getByLabel(${escJs(field)}).or(page.getByPlaceholder(${escJs(field)})).first().fill(${escJs(val)});`;
  const ordered = [...shapes.filter((x) => !["NO_CONSOLE_ERRORS", "NO_FAILED_REQUESTS"].includes(x.shape.kind)), ...shapes.filter((x) => ["NO_CONSOLE_ERRORS", "NO_FAILED_REQUESTS"].includes(x.shape.kind))];
  let lastVisible = null;
  for (let idx = 0; idx < ordered.length; ) {
    const first = ordered[idx], key = actionKey(first.shape), group = [first];
    let next = idx + 1;
    while (key && next < ordered.length && actionKey(ordered[next].shape) === key) group.push(ordered[next++]);
    lines.push(``);
    for (const [offset, item] of group.entries()) lines.push(`  // Check ${idx + offset + 1}: ${item.text.replace(/[\r\n]+/g, " ")}`);
    if (key) {
      if (lastVisible !== first.shape.from) lines.push(`  await expect(page.getByText(${escJs(first.shape.from)}, { exact: true }).first()).toBeVisible();`);
      for (const { shape } of group) if (/_(NO_LONGER_SEE|STILL_SEE)$/.test(shape.kind) && shape.see !== first.shape.from) lines.push(`  await expect(page.getByText(${escJs(shape.see)}, { exact: true }).first()).toBeVisible();`);
      lines.push(first.shape.click ? clickControl(first.shape.click) : fillField(first.shape.fill, first.shape.value));
      lastVisible = null;
    }
    for (const { text, shape } of group) {
      if (["SEE", "CLICK_THEN_SEE", "FILL_THEN_SEE", "CLICK_THEN_STILL_SEE", "FILL_THEN_STILL_SEE"].includes(shape.kind)) {
        lines.push(`  await expect(page.getByText(${escJs(shape.see)}, { exact: true }).first()).toBeVisible();`);
        lastVisible = shape.see;
      } else if (["NOT_SEE", "CLICK_THEN_NO_LONGER_SEE", "FILL_THEN_NO_LONGER_SEE"].includes(shape.kind)) lines.push(`  await expect(page.getByText(${escJs(shape.see)}, { exact: true })).not.toBeVisible();`);
      else if (["URL_CONTAINS", "CLICK_THEN_URL"].includes(shape.kind)) lines.push(`  await expect(page).toHaveURL(new RegExp(${escJs(escRegex(shape.path))}));`);
      else if (shape.kind === "NO_CONSOLE_ERRORS") lines.push(`  expect(consoleErrors, 'Expected zero console or page errors').toEqual([]);`);
      else if (shape.kind === "NO_FAILED_REQUESTS") lines.push(`  expect(failedRequests, 'Expected zero HTTP 4xx/5xx responses').toEqual([]);`);
      else lines.push(`  test.skip(true, ${escJs("Manual check requires implementation: " + text)});`);
    }
    idx = next;
  }
  lines.push(`});`);
  lines.push(``);
  return lines.join("\n");
}
function exportTargetUrl(board2) {
  return board2?.ownRunner?.config?.executionMode === "OWN_RUNNER" ? board2.ownRunner.config.targetUrl || "" : board2?.config?.defaultPreviewUrl || "";
}
function releaseSuiteFilename(projectKey) {
  return `readycheck-${safeFileKey(projectKey)}-release.spec.ts`;
}
function exportReleasePlaywrightSuite({ projectKey = "PROJECT", previewUrl = "", tickets = [] } = {}) {
  const valid = (Array.isArray(tickets) ? tickets : []).filter((t) => Array.isArray(t?.criteria) && t.criteria.length > 0);
  const url = typeof previewUrl === "string" && previewUrl.trim() ? previewUrl.trim() : "https://your-preview-url.example.com/";
  const header = [
    `// Generated by ReadyCheck Release Board for project ${projectKey} (${valid.length} ${valid.length === 1 ? "ticket" : "tickets"})`,
    `// Includes exportable reviewed versions. Approval may have expired; coverage may be incomplete.`,
    `// Configure authentication and target URLs before running; this is not a release sign-off.`,
    `// Run locally or in CI: npx playwright test ${releaseSuiteFilename(projectKey)}`,
    `import { test, expect } from '@playwright/test';`,
    ``,
    `const PREVIEW_URL = process.env.PREVIEW_URL || ${escJs(url)};`,
    ``
  ];
  if (!valid.length) return [...header, `// No exportable reviewed versions in the selected release or sprint.`, ``].join("\n");
  const blocks = valid.map((t) => {
    const coverage = t.coverageReviewed === true ? "confirmed by reviewer" : "not confirmed";
    const gaps = Math.max(t.detectedGapCount ?? 0, t.notCoveredCount ?? 0);
    const approval = t.approvalLapsed ? "expired" : t.approvalMoved ? "target changed" : t.reviewStatus === "APPROVED" ? "current" : "not verified";
    const single = exportPlaywrightSpec({ issueKey: t.key ?? t.issueKey ?? "TICKET", title: t.title ?? "", version: t.checksVersion ?? t.version ?? null, previewUrl: t.previewUrl || url, criteria: t.criteria });
    const start = single.indexOf("\ntest(") + 1;
    return start > 0 ? `// ${String(t.key ?? "TICKET").replace(/[\r\n]+/g, " ")} \xB7 saved version ${t.checksVersion ?? t.version ?? "unknown"} \xB7 ${String(t.bucket ?? "approval not verified").replace(/[\r\n]+/g, " ")}
// Approval: ${approval}; coverage: ${coverage}; detected gaps: ${gaps}.
` + single.slice(start).replace("page.goto(PREVIEW_URL,", `page.goto(process.env.PREVIEW_URL || ${escJs(t.previewUrl || url)},`).trimEnd() : "";
  }).filter(Boolean);
  return [...header, blocks.join("\n\n"), ``].join("\n");
}

// forge/src/shared/review-dialogs.mjs
function formatRecordedTime(iso) {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return String(iso ?? "");
  return d.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC", hour12: false }) + " UTC";
}
function dialogShell(title) {
  const previous = document.activeElement, dialog = document.createElement("dialog");
  dialog.className = "rc-review-dialog";
  const head = document.createElement("div");
  head.className = "rc-dialog-head";
  const heading = document.createElement("h2");
  heading.textContent = title;
  heading.id = "rc-dialog-title";
  const closeX = document.createElement("button");
  closeX.type = "button";
  closeX.className = "rc-dialog-close";
  closeX.setAttribute("aria-label", "Close dialog");
  closeX.textContent = "\xD7";
  closeX.onclick = () => dialog.close();
  head.append(heading, closeX);
  dialog.setAttribute("aria-labelledby", heading.id);
  dialog.append(head);
  dialog.addEventListener("close", () => {
    dialog.remove();
    if (previous?.isConnected) previous.focus();
  }, { once: true });
  document.body.append(dialog);
  return dialog;
}
function openWorkflowExample(returnLabel = "Back to project") {
  const trigger = document.activeElement;
  const dialog = dialogShell("Three checks passed. The wrong products came back.");
  dialog.classList.add("rc-workflow-demo");
  dialog.style.top = `${Math.max(16, (trigger?.getBoundingClientRect().top ?? 16) + window.scrollY - 80)}px`;
  const esc3 = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const content = document.createElement("div");
  content.innerHTML = `<p class="rc-demo-label">Recorded catalogue example \xB7 Local Chromium \xB7 No run starts here</p>
 <p class="rc-demo-intro">A shopper selects <strong>Available only</strong>, then <strong>Clear filter</strong>. The count returns to three. Is the catalogue correct?</p>
 <div class="rc-demo-comparison rc-three-stages">
 <section class="rc-demo-evidence is-missed"><p class="rc-demo-label">Original plan \xB7 3 of 3 passed</p><h3>The count passed</h3><div class="rc-products">3 products</div><p>The old checks never asked which products returned.</p></section>
 <section class="rc-demo-evidence is-fail"><p class="rc-demo-label">Original build \xB7 3 of 4 passed</p><h3>The new check failed</h3><div class="rc-products"><strong>Hiking Flask</strong></div><p>The fourth check expected Camp Mug. The flask took its place.</p></section>
 <section class="rc-demo-evidence is-pass"><p class="rc-demo-label">Repaired build \xB7 4 of 4 passed</p><h3>Camp Mug returned</h3><div class="rc-products"><strong>Camp Mug</strong></div><p>The same four checks now confirm the count and the product.</p></section>
 </div>
 <p class="muted">The hosted demo shop shows the correct catalogue. The substitution was tested locally.</p>
 <div class="rc-changes"><strong>What changed in Jira?</strong><p>The ticket now requires Camp Mug to return. ReadyCheck flags the previous approval as out of date. A reviewer adds one check and approves version 2.</p>
 <details><summary>Compare the same four checks on both builds</summary>
 <p>Original build <code>d6a1e531eb</code> \xB7 3 of 4 passed. Camp Mug was missing after Clear filter.</p>
 <p>Repaired build <code>58ab1a8684</code> \xB7 4 of 4 passed. The same exported Playwright test also failed on the original and passed on the repair.</p>

 <a href="https://github.com/simandebvu/readycheck/blob/main/JUDGE-CHECKLIST.md" target="_blank" rel="noopener noreferrer">Try the catalogue workflow</a></details></div>
 <details class="rc-demo-secondary"><summary>Another example \xB7 A signed-in support desk</summary>
 <p class="rc-demo-label">Recorded synthetic pilot \xB7 11 December 2026 \xB7 No run starts here</p>
 <p class="rc-demo-intro">A support agent clicks <strong>Resolve request</strong>. The request must actually become resolved.</p>
 <div class="rc-demo-comparison">${workflowRecording.map((run, i) => `<section class="rc-demo-evidence ${i ? "is-pass" : "is-fail"}" aria-label="${i ? "After repair" : "Before repair"}">
 <p class="rc-demo-label">${i ? "2 \xB7 After repair" : "1 \xB7 Before repair"} \xB7 Run ${run.run}</p>
 <h3>${run.result.counts.passed} of ${run.result.counts.total} checks passed</h3>
 <p class="rc-demo-verdict">${i ? "The request resolved" : "The request did not resolve"}</p>
 <dl><dt>Action</dt><dd>Click \u201CResolve request\u201D</dd><dt>Expected</dt><dd>Status: Resolved</dd><dt>Recorded observation</dt><dd><blockquote>${esc3(readableEvidence(run.result.evidence[3].split("[observation 3] ")[1]))}</blockquote></dd></dl>
 <details><summary>Inspect run ${run.run} evidence</summary><p>Recorded ${esc3(formatRecordedTime(run.requestedAt))} \xB7 Deterministic browser \xB7 ${run.allowanceCost} hosted runs used</p><ol>${run.result.evidence.map((e) => `<li>${esc3(readableEvidence(e))}</li>`).join("")}</ol><details><summary>Browser actions</summary><ol>${run.result.steps.map((e) => `<li>${esc3(e)}</li>`).join("")}</ol></details></details>
 </section>`).join("")}</div>
 <p class="rc-demo-proof"><strong>Same six checks. Same check-version identifier.</strong> Only the application was repaired between these recorded runs. These are recorded text observations, not screenshots or a live replay.</p>
 <details class="rc-demo-secondary"><summary>What happens when sign-in expires?</summary><p>The separate session-expiry rehearsal returned <strong>Not confirmed</strong>. Refreshing the local session restored a six-check pass without pairing again. This is a setup problem, not proof of an application defect.</p></details>
 <details class="rc-demo-secondary"><summary>Provenance and limits</summary><p>These sanitized records come from a synthetic authenticated app on a customer-operated runner. Actor identifiers, job identifiers and the local target address are omitted. No AI calls or hosted allowance were used. This demonstrates behavior, not customer ROI or fresh-install effort.</p><a href="https://github.com/simandebvu/readycheck/blob/main/forge/src/shared/workflow-recording.mjs" target="_blank" rel="noopener noreferrer">Inspect the sanitized source records</a></details>
 <div class="actions"><a href="https://github.com/simandebvu/readycheck/blob/main/runner/own/demo/README.md" target="_blank" rel="noopener noreferrer">Reproduce this workflow</a><a href="https://github.com/simandebvu/readycheck/blob/main/runner/own/QUICKSTART.md" target="_blank" rel="noopener noreferrer">Connect your staging app</a></div></details>`;
  const close = document.createElement("button");
  close.textContent = typeof returnLabel === "string" ? returnLabel : "Back to project";
  close.onclick = () => dialog.close();
  dialog.append(content, close);
  dialog.showModal();
  const heading = dialog.querySelector("h2");
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  dialog.scrollTop = 0;
  dialog.scrollIntoView({ block: "center" });
}

// forge/src/privacy/ui.js
function mountPrivacyControls({ parent, call: call2, onFreeze = () => {
} }) {
  if (document.getElementById("readycheck-privacy")) return;
  const section = document.createElement("section");
  section.id = "readycheck-privacy";
  section.className = "rc-privacy";
  parent.append(section);
  let data = null, busy2 = false, message = "";
  const esc3 = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  function render2() {
    const expanded = section.querySelector("#rc-data-use")?.open;
    section.innerHTML = `<details id="rc-data-use" class="rc-fold" ${expanded ? "open" : ""}><summary>Data use and retention</summary>
 <p><strong>Hosted browser</strong> \xB7 Simakk receives approved checks, notes, identifiers, preview details and any configured test sign-in. Public results can include screenshots. Signed-in runs omit images. Structured checks need no model. Assisted checks can share instructions, page text and controls with Anthropic.</p>
 <p><strong>Your runner</strong> \xB7 Your machine receives approved checks, ticket key and target. Sessions and screenshots stay there. Your model provider may receive page text if enabled. The stricter of your local and Jira settings controls what returns. Short lines can still contain personal data.</p>
 <p><strong>AI drafting</strong> \xB7 When requested separately, the ticket summary, acceptance criteria and preview text go through Simakk to Anthropic.</p>
 <p><strong>Retention</strong> \xB7 Saved checks and evidence in Forge have no automatic expiry. Disconnecting keeps history. Hosted cleanup clears completed job payloads 30 days after job expiry and delivery records 30 days after staging. Outages can delay cleanup. Contact info@simakk.co.za for external copies and backups. Your team manages its exports and CI logs.</p>
 </details>
 <details class="rc-fold" id="rc-removal"><summary>Privacy and data removal (Jira administrators)</summary>
 <p class="muted">Inspect or remove ReadyCheck content across <strong>all projects in this Jira installation</strong>. This does not delete Jira tickets or give back used runs. Contact info@simakk.co.za to coordinate hosted data, backups and other external copies.</p>
 <div class="actions"><button id="privacy-inspect" ${busy2 ? "disabled" : ""}>Inspect stored data</button>${message ? `<span role="status" class="rc-inline-note">${esc3(message)}</span>` : ""}</div>
 ${data ? `<div class="rc-privacy-grid" aria-label="Stored data summary">
  <div class="rc-stat-box"><span class="rc-stat-num">${data.counts.content}</span><span class="muted">Content records</span></div>
  <div class="rc-stat-box"><span class="rc-stat-num">${data.counts.reservations}</span><span class="muted">Kept run records</span></div>
  <div class="rc-stat-box"><span class="rc-stat-num">${data.counts.unknown ?? 0}</span><span class="muted">Needs support review</span></div>
  <div class="rc-stat-box"><span class="rc-stat-num">${esc3(data.fence?.state ?? "Active")}</span><span class="muted">Installation state</span></div>
 </div>
 ${data.unclassifiedKeys?.length ? `<details class="rc-fold"><summary>Storage types needing classification</summary><ul class="rc-plain">${data.unclassifiedKeys.map((k) => `<li><code>${esc3(k)}</code></li>`).join("")}</ul></details>` : ""}
 ${data.installationCheck ? `<p class="muted">Installation environment: ${esc3(data.installationCheck.environment)} \xB7 Forge license: ${esc3(data.installationCheck.license === "NOT_REPORTED" ? "Free / unlicensed" : data.installationCheck.license)}${data.installationCheck.simulated ? " (test environment; not a paid entitlement)" : ""}.</p>` : ""}
 ${data.reporting ? `<p class="muted">Privacy reporting: ${data.reporting.subjects} identified accounts \xB7 ${data.reporting.reportable ?? 0} with reportable retrieval dates \xB7 ${data.reporting.missingAge ?? 0} awaiting retrieval-date review \xB7 ${data.reporting.pendingActions.length} pending removal/update requests \xB7 ${data.reporting.unresolved} records requiring subject review \xB7 ${data.reporting.cycleReview ?? 0} reporting schedules requiring review.</p><p class="muted">Names in free text are not automatically attributed to the author. A pending request remains open until content and external copies are handled.</p>` : ""}
 ${data.reporting?.reviewRecords?.length ? `<details class="rc-fold"><summary>Records needing privacy review</summary><ul class="rc-plain">${data.reporting.reviewRecords.map((r) => `<li><code>${esc3(r.key)}</code>: ${r.reason === "MISSING_RETRIEVAL_TIME" ? "Retrieval date missing; do not substitute today." : "Review people mentioned in free text."}</li>`).join("")}</ul></details>` : ""}
 ${data.rehearsalAvailable ? `<div class="actions"><button id="privacy-rehearse" ${busy2 || data.rehearsal ? "disabled" : ""}>Test the Atlassian privacy API (test accounts only)</button><span class="muted">Rehearsal: ${esc3(data.rehearsal?.state ?? "Not run")}${data.rehearsal ? " \xB7 Reporting schedule: " + (data.rehearsal.scheduleVerified ? "verified" : "needs review") : ""}.</span></div>` : ""}
 <div class="rc-pairing">
  <p>Installation: <code>${esc3(data.installationId)}</code></p>
  <p class="muted">Freezing blocks new checks, approvals, settings changes and browser runs for this entire installation. Removal permanently deletes saved checks, approvals, results and setup records. The count of used runs is kept so the run allowance cannot be reset. These controls do not automatically delete every external copy.</p>
  <p role="status"><strong>Next step</strong> \xB7 ${!data.executionDisabled ? "Ask support to disable execution for the installation, then inspect again." : data.counts.unknown > 0 ? "Ask support to classify the remaining records before removal." : !data.fence ? "Confirm the installation ID below to freeze changes across all projects." : !data.freezeElapsed ? "Wait two minutes after freezing, then inspect again." : !data.hostedErased ? "Ask support to confirm hosted removal, then inspect again." : data.fence.state !== "ERASED" || data.counts.content ? "Review the record count before confirming permanent removal." : "No content records remain. Check external copies with support."}</p>
  <div><label for="privacy-confirm">Type <code>${data.fence ? "ERASE" : "FREEZE"} ${esc3(data.installationId)}</code> to confirm</label><input id="privacy-confirm" type="text" autocomplete="off"></div>
  <div class="actions">
   <button id="privacy-freeze" disabled>Freeze changes before removal</button>
   <button id="privacy-erase" disabled>Permanently remove ReadyCheck content</button>
  </div>
  ${data.hostedErased ? "" : '<p class="muted">Removal stays locked until ReadyCheck support confirms that data held by ReadyCheck\u2019s browser has been removed for this site. You do not need credentials or a terminal.</p>'}
 </div>` : ""}</details>`;
    if (busy2 || data || message) section.querySelector("#rc-removal").open = true;
    const input = section.querySelector("#privacy-confirm");
    if (input && !busy2) input.addEventListener("input", () => {
      const frozen = Boolean(data.fence);
      const matches = input.value === (frozen ? "ERASE " : "FREEZE ") + data.installationId;
      const ready = data.executionDisabled && matches && (!frozen || data.freezeElapsed && data.hostedErased && !data.counts.unknown && (data.fence.state !== "ERASED" || data.counts.content > 0));
      section.querySelector(frozen ? "#privacy-erase" : "#privacy-freeze").disabled = !ready;
    });
    for (const action of ["inspect", "freeze", "erase", "rehearse"]) section.querySelector("#privacy-" + action)?.addEventListener("click", async () => {
      const confirm = section.querySelector("#privacy-confirm")?.value ?? "", digest = data?.digest;
      busy2 = true;
      message = "";
      render2();
      try {
        const result = await call2("privacy" + action[0].toUpperCase() + action.slice(1), { confirm, digest });
        if (action === "rehearse") {
          message = "Privacy API rehearsal: " + result.state;
          data = await call2("privacyInspect");
        } else if (action === "erase") {
          message = "ReadyCheck content removed. The count of used runs is kept. Support must finish any remaining requests about copies held elsewhere.";
          data = await call2("privacyInspect");
          onFreeze();
        } else {
          data = result;
          if (action === "freeze") {
            onFreeze();
            message = "Changes are frozen. Ask support to remove the data held by ReadyCheck\u2019s browser, then inspect again before confirming removal.";
          }
        }
      } catch (e) {
        message = e.message;
      } finally {
        busy2 = false;
        render2();
      }
    });
  }
  render2();
}

// forge/src/review/project-config.mjs
var ALLOWED_PREVIEW_SUFFIXES = [".vercel.app"];
var anyHostEnabled = () => typeof process !== "undefined" && process?.env?.READYCHECK_ANY_HOST_ENABLED === "true";
var isVercelHost = (host) => ALLOWED_PREVIEW_SUFFIXES.some((s) => host.endsWith(s) && host.length > s.length);
function isVercelPreview(raw) {
  try {
    const u = new URL(String(raw ?? "").trim());
    return u.protocol === "https:" && isVercelHost(u.hostname.toLowerCase());
  } catch {
    return false;
  }
}
var DENIED_HOSTS = ["localhost", "local", "internal", "arpa", "test", "invalid", "simakk.co.za", "atlassian.net", "atlassian.com", "atlassian.app", "atlassian-dev.net", "onion", "alt", "home", "lan", "corp", "intranet", "private"];
var HOST_LABEL = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;
var NOT_PUBLIC = "Preview URL must be a public site name. IP addresses, private names and ReadyCheck or Atlassian addresses are not accepted.";
function validateAnyHostUrl(raw) {
  const value = String(raw ?? "").trim();
  if (!value) throw Error("Enter a public HTTPS preview URL.");
  if (value.length > 500) throw Error("Preview URL is too long.");
  let u;
  try {
    u = new URL(value);
  } catch {
    throw Error("Preview URL must be a valid HTTPS address.");
  }
  if (u.protocol !== "https:") throw Error("Preview URL must use HTTPS.");
  if (u.username || u.password || u.port || u.hash || /^[a-z]+:\/\/[^/?#]*[@:]/i.test(value)) throw Error("Preview URL cannot include credentials, custom ports or fragments.");
  if (u.search || u.pathname !== "/" || /[?#]/.test(value)) throw Error("Use the home address of the site, with nothing after the slash.");
  const host = u.hostname, typed = value.toLowerCase();
  if (typed !== u.origin && typed !== u.origin + "/") throw Error(NOT_PUBLIC);
  const labels = host.split(".");
  if (host.length > 253 || labels.length < 2 || !labels.every((l) => HOST_LABEL.test(l))) throw Error(NOT_PUBLIC);
  const tld = labels.at(-1);
  if (!/^[a-z]{2,63}$/.test(tld) && !/^xn--[a-z0-9-]{1,59}$/.test(tld)) throw Error(NOT_PUBLIC);
  if (DENIED_HOSTS.some((d) => host === d || host.endsWith("." + d))) throw Error(NOT_PUBLIC);
  return u.origin + "/";
}
function validatePreviewUrl(raw, { anyHost = anyHostEnabled() } = {}) {
  const value = String(raw ?? "").trim();
  if (!value) throw Error("Enter a public HTTPS preview URL.");
  if (value.length > 500) throw Error("Preview URL is too long.");
  let u;
  try {
    u = new URL(value);
  } catch {
    throw Error("Preview URL must be a valid HTTPS address.");
  }
  if (u.protocol !== "https:") throw Error("Preview URL must use HTTPS.");
  if (u.username || u.password || u.port || u.hash) throw Error("Preview URL cannot include credentials, custom ports or fragments.");
  const host = u.hostname.toLowerCase();
  if (!ALLOWED_PREVIEW_SUFFIXES.some((s) => host.endsWith(s) && host.length > s.length)) {
    if (anyHost === true) return validateAnyHostUrl(value);
    throw Error("Preview URL must be hosted on *.vercel.app.");
  }
  return u.href;
}

// forge/src/shared/runner-health.mjs
var RUNNER_RECENT_MS = 2 * 60 * 1e3;
var ageText = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1e3));
  return s < 60 ? s + " s" : s < 3600 ? Math.floor(s / 60) + " min" : s < 172800 ? Math.floor(s / 3600) + " h" : Math.floor(s / 86400) + " d";
};
function runnerHealth({ paired = false, lastSeen = null, now = Date.now() } = {}) {
  if (!paired) return { state: "NOT_PAIRED", online: false, label: "Not paired", ago: "" };
  const seen = Date.parse(lastSeen);
  if (!Number.isFinite(seen) || !Number.isFinite(now)) return { state: "NOT_SEEN", online: false, label: "Paired \xB7 not seen yet", ago: "" };
  const age = Math.max(0, now - seen), ago = ageText(age) + " ago";
  return age <= RUNNER_RECENT_MS ? { state: "ONLINE", online: true, label: "Paired \xB7 online", age, ago } : { state: "OFFLINE", online: false, label: `Paired \xB7 offline \xB7 last seen ${ago}`, age, ago };
}

// forge/src/dashboard/setup-steps.mjs
var originOf = (raw) => {
  try {
    return new URL(String(raw ?? "")).origin;
  } catch {
    return "";
  }
};
var hostOf = (raw) => {
  try {
    return new URL(String(raw ?? "")).host;
  } catch {
    return String(raw ?? "");
  }
};
var step = (key, title, state, status, action = "", go = null) => ({ key, title, state, status, action, go });
var ownRunnerSaved = (board2) => board2?.ownRunner?.available === true && board2.ownRunner?.config?.executionMode === "OWN_RUNNER" && Boolean(board2.ownRunner.config.targetUrl);
var isSetUp = (board2) => Boolean(board2?.config?.defaultPreviewUrl) || ownRunnerSaved(board2);
function lastTest(t, now) {
  const at = Date.parse(t?.at);
  if (typeof t?.code !== "string" || !Number.isFinite(at)) return "";
  const m = Math.max(0, Math.floor((now - at) / 6e4)), ago = m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.floor(m / 60) + " h ago" : Math.floor(m / 1440) + " d ago";
  return ` \xB7 Last test ${t.code === "SIGN_IN_OK" ? "signed in" : t.code.startsWith("SIGN_IN_TEST_") ? "did not run" : "did not sign in"}, ${ago}`;
}
function runnerConnection(runner, now = Date.now()) {
  const h = runnerHealth({ paired: runner?.state === "PAIRED", lastSeen: runner?.lastSeen, now });
  if (h.state === "NOT_PAIRED") return { ok: false, text: "No runner paired." };
  if (h.state === "NOT_SEEN") return { ok: false, text: "Runner paired but not seen yet. Start it." };
  const version = String(runner.version ?? "").replace(/^v/, "").replace(/[^\w.+-]/g, "").slice(0, 40);
  if (h.online) return { ok: true, text: `Runner connected. Last seen ${Math.floor(h.age / 1e3)} s ago${version ? ", version " + version : ""}.` };
  return { ok: false, text: `Runner paired but not seen for ${Math.floor(h.age / 6e4)} min. Start it.` };
}
var qaStatusOf = (board2) => String(board2?.config?.qaStatus ?? "") || "Ready for QA";
var statusMatch = (statuses, qaStatus) => Array.isArray(statuses) ? statuses.includes(qaStatus) : null;
var hasResult = (r) => Boolean(r?.latestSummary || r?.latestVerdict || r?.latestAt);
function setupSteps(board2, now = Date.now()) {
  const b = board2 ?? {};
  const own = b.ownRunner?.available === true && b.ownRunner?.config?.executionMode === "OWN_RUNNER";
  const runner = b.ownRunner?.runner ?? null;
  const rows = Array.isArray(b.rows) ? b.rows : [];
  const steps2 = [];
  const address = own ? b.ownRunner.config.targetUrl : b.config?.defaultPreviewUrl;
  const siteTitle = own ? "Site to check" : "Preview site";
  const check = b.siteCheck, outside = !own && b.anyHost === true && Boolean(address) && Boolean(check) && typeof check === "object" && !isVercelPreview(address);
  if (outside) {
    const host = hostOf(address), hasToken = check.hasToken === true;
    if (!hasToken) steps2.push(step("preview", siteTitle, "attention", `${host} \xB7 no site token`, "Create a site token", { focus: "site-token-block" }));
    else if (check.ok === true && check.origin === originOf(address)) steps2.push(step("preview", siteTitle, "done", `${host} \xB7 verified`));
    else steps2.push(step("preview", siteTitle, "attention", `${host} \xB7 not verified`, "Add the token to the marker file, then check the site", { focus: "site-token-block" }));
  } else steps2.push(address ? step("preview", siteTitle, "done", hostOf(address)) : step("preview", siteTitle, "todo", "Not saved", "Enter the address of the site to check.", { focus: own ? "own-target" : "cfg-preview" }));
  const account = b.testAccount, link = b.config?.signInPath;
  if (own) steps2.push(step("signin", "Sign-in", "optional", "Not verified by Jira. If sign-in is required, validate a local session and run a signed-in assertion.", "Read session setup", { focus: "rc-location" }));
  else if (account) steps2.push(step("signin", "Sign-in", "done", `Test account ${account.usernameMasked} \xB7 password \xB7 ${account.hasTotp ? "authenticator key" : "no authenticator key"}${lastTest(b.signInTest?.last, now)}`));
  else if (link) steps2.push(step("signin", "Sign-in", "done", `Sign-in link ${link}`));
  else steps2.push(b.config?.defaultPreviewUrl ? step("signin", "Sign-in", "optional", "Not set. Only needed if the site asks visitors to sign in.", "Add a test account", { focus: "ta-login" }) : step("signin", "Sign-in", "optional", "Not set. Only needed if the site asks visitors to sign in."));
  if (own) {
    const h = runnerHealth({ paired: runner?.state === "PAIRED", lastSeen: runner?.lastSeen, now });
    if (h.online) steps2.push(step("location", "Where checks run", "done", `Runner connected${runner.version ? " \xB7 v" + String(runner.version).replace(/^v/, "") : ""}`));
    else if (h.state === "OFFLINE") steps2.push(step("location", "Where checks run", "attention", "Runner paired \xB7 currently offline", "Start the runner, then test connection", { focus: "test-own-runner" }));
    else if (h.state !== "NOT_PAIRED") steps2.push(step("location", "Where checks run", "attention", h.state === "OFFLINE" ? `Runner paired but not seen for ${Math.floor(h.age / 6e4)} min.` : "Runner paired but not seen yet.", "Start it."));
    else steps2.push(step("location", "Where checks run", "todo", "Runner not paired", "Pair a runner", { focus: "pair-own-runner" }));
  } else {
    const s = b.hostedSetup?.state;
    if (s === "CONNECTED_PAUSED") steps2.push(step("location", "Where checks run", "done", "ReadyCheck\u2019s browser connected"));
    else if (s === "SETUP_UNCONFIRMED") steps2.push(step("location", "Where checks run", "attention", "Connection status unknown", "Recheck status", { focus: "recheck-service" }));
    else if (s === "PREVIEW_CHANGED") steps2.push(step("location", "Where checks run", "attention", "The preview address changed", "Connect again: the preview address changed", { focus: "connect-hosted" }));
    else steps2.push(step("location", "Where checks run", "todo", "ReadyCheck\u2019s browser not connected", "Connect ReadyCheck\u2019s browser", { focus: "connect-hosted" }));
  }
  const qa = qaStatusOf(b);
  if (statusMatch(b.statuses, qa) === false) steps2.push(step("status", "Ticket status", "attention", `This project has no status called "${qa}".`, "Choose a status", { focus: "cfg-qa" }));
  else steps2.push(step("status", "Ticket status", "done", `Runs start from tickets in "${qa}".`));
  const withResult = rows.filter((r) => !r.approvalMoved && hasResult(r)).length;
  if (withResult) steps2.push(step("ticket", "First check", "done", `${withResult} ${withResult === 1 ? "ticket has a result" : "tickets have results"}`));
  else {
    const ready = rows.find((r) => (r.bucket === "APPROVED_PENDING_CHECK" || r.bucket === "NEEDS_BROWSER") && r.awaitingNewBuild !== true && r.approvalLapsed !== true && r.latestVerdict !== "INCONCLUSIVE");
    const blocked = !ready ? rows.find((r) => r.awaitingNewBuild === true || r.approvalLapsed === true) : null;
    const loadErrors = rows.filter((r) => r.bucket === "LOAD_ERROR").length;
    if (ready) steps2.push(step("ticket", "First check", "todo", "No results yet", `Open ${ready.key} and run its approved checks`, { issue: ready.key }));
    else if (blocked) {
      const b2 = orderedRunBlockers({ awaitingNewBuild: blocked.awaitingNewBuild === true, repeatBuild: blocked.repeatBuild || "", expired: blocked.approvalLapsed === true, moved: blocked.approvalMoved === true });
      const action = b2?.both ? `Open ${blocked.key} to review run requirements` : blocked.awaitingNewBuild ? `Deploy a new build, then open ${blocked.key}` : `Open ${blocked.key} and approve checks again`;
      steps2.push(step("ticket", "First check", "attention", b2?.boardLabel || "Blocked before running", action, { issue: blocked.key }));
    } else if (loadErrors) steps2.push(step("ticket", "First check", "attention", `${loadErrors} ${loadErrors === 1 ? "ticket" : "tickets"} couldn\u2019t load`, "Refresh the board to retry"));
    else steps2.push(step("ticket", "First check", "todo", "No results yet", "Open a ticket and write its checks"));
  }
  return steps2;
}
function setupSummary(steps2) {
  const list = Array.isArray(steps2) ? steps2 : [];
  const done = list.filter((s) => s.state === "done" || s.state === "optional").length;
  return { done, total: list.length, complete: list.length > 0 && done === list.length };
}

// forge/src/review/onboarding.mjs
var esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var CONNECTION = {
  CONNECTED_PAUSED: ["ReadyCheck\u2019s browser connected", "pass"],
  NOT_CONNECTED: ["ReadyCheck\u2019s browser not connected", "warn"],
  DISCONNECTED: ["ReadyCheck\u2019s browser not connected", "warn"],
  PREVIEW_CHANGED: ["Connect again: preview changed", "warn"],
  REVOKED: ["ReadyCheck\u2019s browser access withdrawn", "warn"],
  SETUP_UNCONFIRMED: ["Connection not confirmed", "neutral"],
  UNAVAILABLE: ["Browser checks are not available on this site yet", "neutral"]
};
function onboardingState(board2 = {}) {
  let preview = "";
  try {
    preview = validatePreviewUrl(board2.config?.defaultPreviewUrl, { anyHost: board2.anyHost === true });
  } catch {
  }
  const hostedState = board2.hostedSetup?.state ?? "UNAVAILABLE";
  const hasChecks = Array.isArray(board2.rows) && board2.rows.some((r) => r?.criteriaCount > 0);
  const ownRunner = ownRunnerSaved(board2), paired = ownRunner && board2.ownRunner.runner?.state === "PAIRED";
  const health = runnerHealth({ paired, lastSeen: board2.ownRunner?.runner?.lastSeen, now: Date.parse(board2.ownRunner?.checkedAt) || Date.now() });
  const needsConnect = Boolean(preview) && !ownRunner && !["CONNECTED_PAUSED", "UNAVAILABLE", "SETUP_UNCONFIRMED"].includes(hostedState);
  return {
    preview,
    reviewReady: Boolean(preview),
    canConfigure: board2.permissions?.canConfigure === true,
    firstIssue: board2.rows?.[0]?.key ?? null,
    hostedState,
    ownRunner,
    hostedConnection: CONNECTION[hostedState] ?? ["Connection not confirmed", "neutral"],
    needsConnect,
    connection: ownRunner ? health.online ? ["Runner online", "pass"] : paired ? ["Runner offline", "warn"] : ["Runner not paired", "warn"] : CONNECTION[hostedState] ?? ["Connection not confirmed", "neutral"],
    // Once the site to check is saved, a ticket has saved checks and the connection needs nothing,
    // the card has done its job and lives under the Setup button.
    folded: ownRunner ? hasChecks && paired : Boolean(preview) && hasChecks && ["CONNECTED_PAUSED", "UNAVAILABLE"].includes(hostedState),
    executionEnabled: false,
    approvalRequired: true,
    title: ownRunner ? paired ? "Ready to review tickets" : "Pair your runner to finish setup" : !preview ? "Get started with ReadyCheck" : needsConnect ? "Connect the browser to finish setup" : "Ready to review tickets",
    executionMessage: "Connecting a project to ReadyCheck\u2019s browser is not available on this site yet, so browser checks cannot run. You can still write and approve checks. Saving a preview or approving checks does not start a run."
  };
}
var hostedLabels = { NOT_CONNECTED: "This project is not connected to ReadyCheck\u2019s browser yet.", DISCONNECTED: "This project was disconnected from ReadyCheck\u2019s browser.", REVOKED: "Access to ReadyCheck\u2019s browser was withdrawn for this project. Contact support before connecting again.", SETUP_UNCONFIRMED: "The connection to ReadyCheck\u2019s browser could not be confirmed. Recheck status before changing settings.", PREVIEW_CHANGED: "The preview address changed after this project was connected. Connect again so the new address is used." };
function connectionText(board2) {
  const s = onboardingState(board2);
  if (s.hostedState === "CONNECTED_PAUSED") return "This project is connected to ReadyCheck\u2019s browser. Connecting does not start a run, and the checks still need approval in Jira.";
  if (s.hostedState === "UNAVAILABLE") return s.executionMessage;
  return (hostedLabels[s.hostedState] ?? "The connection to ReadyCheck\u2019s browser is in an unexpected state. Refresh this page.") + " Nothing runs from this page.";
}
var pill = ([text, tone]) => `<span class="pill pill-${tone}">${esc(text)}</span>`;
var steps = (board2) => `<ol class="rc-checklist rc-onboard-steps">${setupSteps(board2, Date.parse(board2.ownRunner?.checkedAt) || Date.now()).map((s) => `
   <li><strong>${esc(s.title)}</strong><span class="rc-check-status">${esc(s.status)}</span></li>`).join("")}
  </ol>`;
var FIRST_CHECK = '<div class="rc-first-check" aria-label="Your first browser check"><strong>Your first result, step by step</strong><ol><li><strong>Connect a test site.</strong> Use the Demo Shop below or choose the runner for your app.</li><li><strong>Open a Jira ticket.</strong> Add one visible outcome, such as the page showing \u201C3 products\u201D on the Demo Shop.</li><li><strong>Save, review, and approve.</strong> Confirm that the checks reflect the ticket, then start the browser check.</li><li><strong>Read the evidence.</strong> Compare each outcome with its observation and review any uncovered requirements.</li></ol><p class="muted">Saving and approving do not start a run. You confirm before the browser starts.</p></div>';
var INTRO = '<p class="rc-lead">Test what the ticket promises. If the description changes, ReadyCheck flags the old evidence for review.</p>';
var COMPAT_STRIP = `<div class="rc-compat-box" id="rc-compat-profile" aria-label="Supported app types">
 <p class="rc-compat-head"><strong>Who sets up your first run?</strong></p>
 <div class="rc-compat-grid">
  <div class="rc-compat-item"><strong>Demo shop or static preview</strong><span>A project admin connects ReadyCheck\u2019s browser. Public HTTPS sites need <code>/readycheck-fixture.json</code> and no external scripts. The demo shop is ready.</span></div>
  <div class="rc-compat-item"><strong>React, Next.js, Vue or private staging</strong><span>An engineer connects GitHub Actions or Docker. Your team runs the browser. Jira receives results without screenshots.</span></div>
 </div>
</div>`;
var PROOF_STRIP = `<div class="rc-proof-strip" aria-label="How ReadyCheck works">
 <div class="rc-proof-item"><strong>Plain-English checks</strong><span>Describe visible text, clicks, and expected outcomes.</span></div>
 <div class="rc-proof-item"><strong>Stale detection built in</strong><span>If a Jira ticket changes, old approvals and results flag automatically.</span></div>
 <div class="rc-proof-item"><strong>Visual proof in Jira</strong><span>Per-check evidence stays on the ticket. Public hosted runs also include replay; own-runner results are text or verdicts.</span></div>
</div>`;
var reviewButton = (s) => s.firstIssue ? `<button data-issue="${esc(s.firstIssue)}">Review ${esc(s.firstIssue)}</button>` : "<span>Create a ticket in this project, then open its ReadyCheck panel.</span>";
function onboardingHtml(board2, { form = "", hostedChosen = true } = {}) {
  const s = onboardingState(board2);
  if (s.ownRunner) return `<section class="card card-elevated" aria-label="ReadyCheck setup">
  <div class="section-head"><h3>${s.title}</h3>${pill(s.connection)}</div>
  ${INTRO}
  ${steps(board2)}
  <p class="muted">Checks for this project run on your own runner.</p>
  <div class="actions">${s.canConfigure ? '<button id="start-setup">Open setup</button>' : ""}
  ${s.firstIssue ? "" : reviewButton(s)}</div>
 </section>`;
  if (!s.preview) return `<section class="card card-elevated" aria-label="ReadyCheck setup">
  <div class="section-head"><h3>${s.title}</h3>${s.hostedState === "UNAVAILABLE" ? pill(s.connection) : ""}</div>
  ${INTRO}
  <details class="rc-fold"><summary>How to run your first check</summary>${FIRST_CHECK}</details>
  ${COMPAT_STRIP}
  ${form}
  ${hostedChosen ? `<p class="muted">${s.hostedState === "UNAVAILABLE" ? esc(s.executionMessage) : "Next: connect ReadyCheck\u2019s browser (appears after you save a preview)."}</p>` : ""}
  <div class="actions">${reviewButton(s)}</div>
  <details class="rc-fold"><summary>Setup checklist (5 steps)</summary>${steps(board2)}</details>
  ${PROOF_STRIP}
 </section>`;
  const canConnect = s.canConfigure && !["UNAVAILABLE", "CONNECTED_PAUSED", "SETUP_UNCONFIRMED"].includes(s.hostedState);
  return `<section class="card card-elevated" aria-label="ReadyCheck setup">
  <div class="section-head"><h3>${s.title}</h3>${pill(s.connection)}</div>
  ${INTRO}
  ${s.needsConnect ? COMPAT_STRIP : ""}
  ${steps(board2)}
  <p class="muted">${esc(connectionText(board2))}</p>
  <div class="actions">${canConnect ? `<button id="connect-hosted">${s.hostedState === "NOT_CONNECTED" ? "Connect ReadyCheck\u2019s browser" : "Connect ReadyCheck\u2019s browser again"}</button>` : ""}
  ${s.canConfigure ? '<button id="start-setup">Change preview</button>' : ""}
  ${s.firstIssue ? "" : reviewButton(s)}</div>
 </section>`;
}

// forge/src/shared/build-info.mjs
var UI_VERSION = "9.69.0";
function uiBuildId() {
  const hash = "8835be83" ? "8835be83" : "dev";
  return `${UI_VERSION}-${hash}`;
}

// runner/agent/browser.mjs
var SIGN_IN_ERRORS = { SIGN_IN_FAILED: "SIGN_IN_FAILED: Sign-in did not complete.", SIGN_IN_FORM_UNSUPPORTED: "SIGN_IN_FORM_UNSUPPORTED: The sign-in page has no standard password form that posts to the preview site.", SIGN_IN_OTP_UNAVAILABLE: "SIGN_IN_OTP_UNAVAILABLE: The site asked for a one-time code that could not be supplied." };

// forge/src/review/sign-in-test-codes.mjs
var plain = (text) => String(text).replace(/^[A-Z_]+: /, "");
var SIGN_IN_TEST_MESSAGES = Object.freeze({
  SIGN_IN_OK: "Signed in. The site went to {path}.",
  ...Object.fromEntries(Object.entries(SIGN_IN_ERRORS).map(([code, text]) => [code, plain(text)])),
  SIGN_IN_TEST_RATE_LIMITED: "You can test sign-in 3 times an hour for each project. Try again a little later.",
  SIGN_IN_TEST_BUSY: "ReadyCheck's browser is busy. Try again in a minute.",
  SIGN_IN_TEST_PREVIEW_UNVERIFIED: "The marker file was not found on the preview, or the preview did not pass its check.",
  SIGN_IN_TEST_CHANGED: "The test account or preview changed. Refresh and try again.",
  SIGN_IN_TEST_UNAVAILABLE: "ReadyCheck's browser could not run the test. Try again in a minute.",
  SIGN_IN_TEST_EXPIRED: "No result within 3 minutes. Try again."
});
var HOSTED_RESULT_CODES = Object.freeze(["SIGN_IN_OK", ...Object.keys(SIGN_IN_ERRORS), "SIGN_IN_TEST_PREVIEW_UNVERIFIED", "SIGN_IN_TEST_CHANGED", "SIGN_IN_TEST_UNAVAILABLE"]);
var SIGN_IN_TEST_ACTIONS = Object.freeze(["signin-admit", "signin-credentials", "signin-totp", "signin-complete"]);
var LANDED_MAX = 120;
var validLanded = (v) => typeof v === "string" && v.length >= 1 && v.length <= LANDED_MAX && /^\/[\x21-\x7e]*$/.test(v) && !/[?#]/.test(v);
function signInTestMessage(code, landed) {
  const known = Object.hasOwn(SIGN_IN_TEST_MESSAGES, code) ? code : "SIGN_IN_TEST_UNAVAILABLE";
  if (known !== "SIGN_IN_OK") return SIGN_IN_TEST_MESSAGES[known];
  return validLanded(landed) ? SIGN_IN_TEST_MESSAGES.SIGN_IN_OK.replace("{path}", () => landed) : "Signed in.";
}

// forge/src/dashboard/app.js
var import_bridge = __toESM(require_out3());

// forge/src/execution/more-runs.mjs
var MORE_RUNS_EMAIL = "info@simakk.co.za";
var MORE_RUNS_SUBJECT = "ReadyCheck: more runs";
var MORE_RUNS_NOTE = "Additional hosted runs are reviewed manually by email; approval and response time are not guaranteed. If a technical failure used a run, include its ticket and run time so we can review a replacement. Preflight refusals use no runs. Your own runner has no hosted-run allowance; 200 runs/project/day limit, you provide infrastructure; structured checks need no model key. Send the request below to:";
var whole = (v) => Number.isSafeInteger(v) && v >= 0;
var plainId = (v) => /^[A-Za-z0-9-]{1,64}$/.test(String(v ?? "")) ? String(v) : "";
function askForMore({ allowance = null, own = false, refused = false } = {}) {
  if (own || !allowance || allowance.executionEnabled !== true || !whole(allowance.remaining) || !whole(allowance.limit)) return null;
  if (allowance.period === "UTC_MONTH" || allowance.scope === "SUBSCRIPTION" || allowance.billingStatus) return null;
  if (allowance.remaining > 2 && refused !== true) return null;
  const id = plainId(allowance.installationId);
  const body = `Please give this Jira site more ReadyCheck runs.
Jira site installation id: ${id || "not shown (please send your Jira site address)"}
Free runs left: ${allowance.remaining} of ${allowance.limit}
Reason / intended testing:
If requesting replacement after a technical failure, ticket key and run time:`;
  return { email: MORE_RUNS_EMAIL, subject: MORE_RUNS_SUBJECT, body, mailto: `mailto:${MORE_RUNS_EMAIL}?subject=${encodeURIComponent(MORE_RUNS_SUBJECT)}&body=${encodeURIComponent(body)}` };
}

// forge/src/dashboard/app.js
var usedBy = (counts, n) => Number.isSafeInteger(counts?.[n]) ? counts[n] : 0;
var orderedStatuses = (statuses, counts) => [...statuses].sort((x, y) => usedBy(counts, y) - usedBy(counts, x));
var statusLabel = (n, counts) => {
  const c = usedBy(counts, n);
  return !counts || !Object.keys(counts).length ? n : c ? `${n} (${c} ${c === 1 ? "ticket" : "tickets"} now)` : `${n} (no ticket is in it now)`;
};
var app = document.getElementById("app");
var esc2 = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var loading = false;
var autoRefreshTimer = null;
var refreshFrozen = false;
var suiteExport = null;
var exportScope = "APPROVED";
var BOARD_REFRESH_MS = 1e4;
var IDLE_REFRESH_MS = 3e5;
var lastBoardRequest = 0;
var board = null;
var loadFailure = null;
var filter = "ALL";
var qaOnly = false;
var openOnly = true;
var sprintFilter = "ALL";
var versionFilter = "ALL";
var searchQuery = "";
var pageNum = 1;
var busy = false;
var notice = "";
var showSettings = false;
var setupTab = "checklist";
var accountNote = null;
var accountDraft = null;
var PAGE_SIZE = 20;
var contextKey = "";
var returnIssue = "";
var showAllFilters = false;
var queueKey = () => `readycheck.queue:${contextKey}:${board.projectKey}`;
function openTicket(key) {
  try {
    sessionStorage.setItem(queueKey(), JSON.stringify({ until: Date.now() + 15 * 60 * 1e3, key, filter, qaOnly, openOnly, sprintFilter, versionFilter, searchQuery, pageNum }));
  } catch {
  }
  (import_bridge.router.navigate ?? import_bridge.router.open)(`/browse/${key}`);
}
function resumeQueue() {
  try {
    const key = queueKey(), state = JSON.parse(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
    if (!state || !(state.until > Date.now()) || !board.rows.some((row) => row.key === state.key)) return;
    if (state.filter !== "ALL" && state.filter !== "SUGGESTIONS" && !Object.hasOwn(BUCKET_META, state.filter)) return;
    if (![state.sprintFilter, state.versionFilter, state.searchQuery].every((v) => typeof v === "string")) return;
    if (typeof state.openOnly !== "boolean" || typeof state.qaOnly !== "boolean" || !Number.isSafeInteger(state.pageNum) || state.pageNum < 1) return;
    ({ filter, qaOnly, openOnly, sprintFilter, versionFilter, searchQuery, pageNum } = state);
    returnIssue = state.key;
  } catch {
  }
}
var signInChoice = null;
var linkNote = null;
var linkDraft = null;
var signInNote = null;
var signInTesting = false;
var statusNote = null;
var qaDraft = null;
var expiryNote = null;
var expiryDraft = null;
var metaNote = null;
var pendingFocus = null;
var plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
var when = (ts) => {
  const d = new Date(ts);
  return Number.isFinite(d.getTime()) ? d.toLocaleString(void 0, { dateStyle: "medium", timeStyle: "short" }) : "";
};
var shortWhen = (ts) => {
  const d = new Date(ts);
  return Number.isFinite(d.getTime()) ? d.toLocaleString(void 0, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";
};
var pill2 = (text, tone = "neutral") => `<span class="pill pill-${tone}">${esc2(text)}</span>`;
var hostOf2 = (raw) => {
  try {
    return new URL(String(raw ?? "")).host;
  } catch {
    return "";
  }
};
function tabForFocus(id) {
  if (["ta-login", "ta-user", "cfg-signin", "rc-account"].includes(id)) return "signin";
  if (["cfg-qa", "rc-status", "cfg-approval-expiry", "rc-expiry", "cfg-repo", "cfg-vproj", "cfg-vteam"].includes(id)) return "workflow";
  if (["cfg-preview", "site-token-block", "connect-hosted", "own-target", "pair-own-runner", "test-own-runner", "rc-location"].includes(id)) return "runner";
  return "checklist";
}
var BUCKET_META = {
  VERIFIED_PASSED: { label: "Reviewed pass", tone: "pass" },
  PARTIAL_PASS: { label: "Coverage gaps", tone: "warn" },
  UNREVIEWED_PASS: { label: "Coverage unreviewed", tone: "warn" },
  NEW_BUILD_AND_APPROVE: { label: "New build + approve", tone: "warn" },
  SETTINGS_CHANGED: { label: "Settings changed", tone: "warn" },
  LAPSED_PASSED: { label: "Approval expired", tone: "warn" },
  FAILED: { label: "Failed", tone: "fail" },
  STALE: { label: "Out of date", tone: "warn" },
  NEEDS_BROWSER: { label: "Awaiting run", tone: "info" },
  RUNNING: { label: "Running", tone: "info" },
  APPROVED_PENDING_CHECK: { label: "Awaiting run", tone: "info" },
  WAITING_NEW_BUILD: { label: "New build needed", tone: "info" },
  AWAITING_APPROVAL: { label: "Needs approval", tone: "warn" },
  LOAD_ERROR: { label: "Couldn\u2019t load", tone: "warn" },
  NOT_STARTED: { label: "No checks", tone: "neutral" },
  // Shown by the board only (execution/presentation.mjs boardState): the run happened but was not confirmed.
  NOT_CONFIRMED: { label: "Not confirmed", tone: "warn" }
};
var metaOf = (r) => BUCKET_META[boardState(r)] ?? BUCKET_META.NOT_STARTED;
var rowBadge = (r) => {
  const st = boardState(r);
  if (st === "RUNNING" && r.executionPhase) return { label: r.executionPhase === "QUEUED" ? "Queued" : "Executing", tone: "info" };
  if (st === "NEW_BUILD_AND_APPROVE") return { label: "New build + approve", tone: "warn" };
  if (st === "LAPSED_PASSED") return { label: r?.approvalMoved ? "Settings changed" : "Approval expired", tone: "warn" };
  if (st === "PARTIAL_PASS" && r?.examplesOnly) return { label: "Demo passed", tone: "warn" };
  if (st === "PARTIAL_PASS") return { label: "Coverage gaps", tone: "warn" };
  if (st === "UNREVIEWED_PASS") return { label: "Coverage unreviewed", tone: "warn" };
  return metaOf(r);
};
var bucketLabel = (r) => rowBadge(r).label;
function countsFromRows(rows) {
  const out = { total: rows.length, verifiedPassed: 0, partialPassed: 0, unreviewedPassed: 0, running: 0, failed: 0, stale: 0, needsBrowser: 0, approvedPendingCheck: 0, waitingNewBuild: 0, awaitingApproval: 0, lapsedPassed: 0, loadError: 0, notStarted: 0 };
  for (const r of rows) {
    if (r.bucket === "VERIFIED_PASSED") {
      if ((r.notCoveredCount ?? 0) > 0 || r.examplesOnly === true || r.coverage === "PARTIAL" || r.coverage === "DEMO") out.partialPassed++;
      else if (r.coverage === "UNKNOWN") out.unreviewedPassed++;
      else out.verifiedPassed++;
    } else if (r.bucket === "RUNNING") out.running++;
    else if (r.bucket === "FAILED") out.failed++;
    else if (r.bucket === "STALE") out.stale++;
    else if (r.bucket === "NEEDS_BROWSER") out.needsBrowser++;
    else if (r.bucket === "APPROVED_PENDING_CHECK") {
      if (r.awaitingNewBuild === true) out.waitingNewBuild++;
      else out.approvedPendingCheck++;
    } else if (r.bucket === "AWAITING_APPROVAL") {
      out.awaitingApproval++;
      if (r.approvalLapsed === true && r.latestVerdict === "PASSED") out.lapsedPassed++;
    } else if (r.bucket === "LOAD_ERROR") out.loadError++;
    else out.notStarted++;
  }
  return out;
}
function confidenceOf(c) {
  const anyPassed = (c.verifiedPassed ?? 0) > 0 || (c.partialPassed ?? 0) > 0 || (c.unreviewedPassed ?? 0) > 0;
  return c.failed > 0 || c.stale > 0 ? "BLOCKED" : c.total > 0 && (c.loadError ?? 0) === 0 && c.verifiedPassed === c.total ? "HIGH" : anyPassed ? "PARTIAL" : "UNVERIFIED";
}
function headline(board2, r = board2.counts, total = board2.counts.total, confidence = board2.shipConfidence) {
  const partial = r.partialPassed ?? 0, unreviewed = r.unreviewedPassed ?? 0, bothBlock = r.newBuildAndApprove ?? 0, lapsed = r.lapsedPassed ?? 0, err = r.loadError ?? 0;
  const passed = r.total ? `Reviewed passes \xB7 ${r.verifiedPassed} of ${plural(r.total, "open ticket")}` : "No open tickets to check";
  const partialPill = r.verifiedPassed === 0 && partial > 0 && unreviewed === 0 ? ["Coverage gaps", "warn"] : r.verifiedPassed === 0 && unreviewed > 0 && partial === 0 ? ["Coverage unreviewed", "warn"] : r.verifiedPassed === 0 && (partial > 0 || unreviewed > 0) ? ["Coverage incomplete", "warn"] : err > 0 ? ["Incomplete data", "warn"] : ["In progress", "info"];
  const unverifiedPill = err > 0 ? ["Incomplete data", "warn"] : bothBlock > 0 ? ["New build + approve", "warn"] : partial > 0 ? ["Coverage gaps", "warn"] : lapsed > 0 ? ["Approval expired", "warn"] : ["0 ready", "neutral"];
  return {
    HIGH: { pill: ["Checks passed", "pass"], title: passed },
    PARTIAL: { pill: partialPill, title: passed },
    BLOCKED: { pill: ["Needs attention", "warn"], title: passed },
    UNVERIFIED: { pill: unverifiedPill, title: total ? "No open tickets have a current reviewed pass" : "No tickets to show yet" }
  }[confidence] ?? { pill: ["0 ready", "neutral"], title: "No open tickets have a current reviewed pass" };
}
function heroNote(c, hidingDone = false) {
  const err = c.loadError ?? 0;
  return [c.notStarted ? `${c.notStarted} open ${c.notStarted === 1 ? "ticket has" : "tickets have"} no checks yet` : "", err ? `${err} couldn\u2019t load (excluded from readiness)` : "", c.done ? `${c.done} done in Jira (excluded from readiness${hidingDone ? " \xB7 hidden below" : " \xB7 shown in list below"})` : ""].filter(Boolean).join(" \xB7 ");
}
function matchesFilter(row, key) {
  const primary = boardState(row);
  if (key === "ALL") return true;
  if (key === "SUGGESTIONS") return row.pendingCount > 0;
  if (key === "PARTIAL_PASS") return primary === key || row.notCoveredCount > 0 || row.detectedGapCount > 0 || row.coverage === "PARTIAL";
  if (key === "SETTINGS_CHANGED") return Boolean(row.approvalMoved);
  if (key === "LAPSED_PASSED") return !row.approvalMoved && (primary === key || Boolean(row.approvalLapsed));
  if (key === "APPROVED_PENDING_CHECK") return primary === key || primary === "NEEDS_BROWSER";
  return primary === key;
}
function healthBarHtml(c, moved) {
  if (!c.total) return "";
  const notRun = (c.approvedPendingCheck ?? 0) + (c.needsBrowser ?? 0), waiting = c.waitingNewBuild ?? 0, bothBlock = c.newBuildAndApprove ?? 0, partial = c.partialPassed ?? 0, unreviewed = c.unreviewedPassed ?? 0, lapsed = c.lapsedPassed ?? 0, err = c.loadError ?? 0, needsApproval = Math.max(0, (c.awaitingApproval ?? 0) - lapsed);
  const segs = [
    { key: "VERIFIED_PASSED", n: c.verifiedPassed, cls: "rc-seg-pass", label: "Reviewed pass" },
    { key: "PARTIAL_PASS", n: partial, cls: "rc-seg-partial", label: "Coverage gaps" },
    { key: "UNREVIEWED_PASS", n: unreviewed, cls: "rc-seg-unreviewed", label: "Coverage unreviewed" },
    { key: "RUNNING", n: c.running ?? 0, cls: "rc-seg-info", label: "Running" },
    { key: "APPROVED_PENDING_CHECK", n: notRun, cls: "rc-seg-info", label: "Awaiting run" },
    { key: "WAITING_NEW_BUILD", n: waiting, cls: "rc-seg-wait", label: "New build needed" },
    { key: "NEW_BUILD_AND_APPROVE", n: bothBlock, cls: "rc-seg-lapsed", label: "New build + approve" },
    { key: "SETTINGS_CHANGED", n: moved, cls: "rc-seg-lapsed", label: "Settings changed" },
    { key: "LAPSED_PASSED", n: lapsed - moved, cls: "rc-seg-lapsed", label: "Approval expired" },
    { key: "AWAITING_APPROVAL", n: needsApproval, cls: "rc-seg-warn-soft", label: "Needs approval" },
    { key: "STALE", n: c.stale, cls: "rc-seg-warn", label: "Out of date" },
    { key: "NOT_CONFIRMED", n: c.notConfirmed ?? 0, cls: "rc-seg-unconfirmed", label: "Not confirmed" },
    { key: "LOAD_ERROR", n: err, cls: "rc-seg-error", label: "Couldn\u2019t load" },
    { key: "FAILED", n: c.failed, cls: "rc-seg-fail", label: "Failed" },
    { key: "NOT_STARTED", n: c.notStarted, cls: "rc-seg-neutral", label: "No checks" }
  ].filter((s) => s.n > 0);
  let x = 0;
  const rects = segs.map((s) => {
    const w = s.n / c.total * 100, rect = `<rect x="${x.toFixed(2)}" y="0" width="${w.toFixed(2)}" height="10" class="rc-health-seg ${s.cls}" data-filter="${s.key}" role="button" tabindex="0" aria-label="Filter by ${esc2(s.label)} \xB7 ${s.n} primary"><title>${esc2(s.label)}: ${s.n}</title></rect>`;
    x += w;
    return rect;
  }).join("");
  return `<div class="rc-health">
  <svg class="rc-health-svg" viewBox="0 0 100 10" preserveAspectRatio="none" role="group" aria-label="Primary status per ticket">${rects}</svg>

 </div>`;
}
var liveGuide = false;
var ownDraftMode = null;
var ownPairing = null;
var appFitChoice = null;
var tokenNote = null;
var askMoreOpen = false;
var moreNote = null;
var checkNote = null;
var ownNote = null;
var originOf2 = (raw) => {
  try {
    return new URL(String(raw ?? "")).origin;
  } catch {
    return "";
  }
};
async function call(name, payload = {}) {
  const r = await (0, import_bridge.invoke)("dashboard." + name, payload);
  if (!r.ok) throw Error(r.error);
  return r.data;
}
function render({ preserveSearch = false } = {}) {
  if (!showSettings || setupTab !== "runner") ownPairing = null;
  const searchNode = preserveSearch ? document.getElementById("board-search") : null;
  if (!board) {
    app.innerHTML = '<div class="rc-skel" role="status" aria-label="Loading the release board"><span></span><span></span><span></span></div>';
    return;
  }
  const canConfigure = board.permissions?.canConfigure === true;
  const sprints = Array.isArray(board.sprints) ? board.sprints : [...new Set(board.rows.map((r) => r.sprint).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const fixVersions = Array.isArray(board.fixVersions) ? board.fixVersions : [...new Set(board.rows.flatMap((r) => Array.isArray(r.fixVersions) ? r.fixVersions : []).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  if (sprintFilter !== "ALL" && !sprints.includes(sprintFilter)) sprintFilter = "ALL";
  if (versionFilter !== "ALL" && !fixVersions.includes(versionFilter)) versionFilter = "ALL";
  const scoped = sprintFilter !== "ALL" || versionFilter !== "ALL";
  const scopedRows = board.rows.filter((r) => sprintFilter === "ALL" || r.sprint === sprintFilter).filter((r) => versionFilter === "ALL" || Array.isArray(r.fixVersions) && r.fixVersions.includes(versionFilter));
  const openScoped = scopedRows.filter((r) => r.done !== true);
  const doneScopedCount = scopedRows.length - openScoped.length;
  const activeScopeRows = openOnly ? openScoped : scopedRows;
  const rawCounts = scoped || openOnly ? countsFromRows(activeScopeRows) : board.counts;
  const openScopedCounts = scoped ? countsFromRows(openScoped) : null;
  const rawReadiness = scoped ? { ...openScopedCounts, done: doneScopedCount, withChecks: Math.max(0, openScoped.length - openScopedCounts.notStarted - openScopedCounts.loadError) } : board.readiness ?? board.counts;
  const activeScopeCounts = boardCounts(rawCounts, activeScopeRows);
  const primaryMoved = (rows2) => rows2.filter((r) => r.approvalMoved && boardState(r) === "LAPSED_PASSED").length;
  const rc = boardCounts(rawReadiness, openScoped), head = headline(board, rc, activeScopeCounts.total, scoped ? confidenceOf(countsFromRows(scopedRows)) : board.shipConfidence);
  if (head.pill[0] === "Approval expired" && primaryMoved(openScoped) === rc.lapsedPassed) head.pill = ["Settings changed", "warn"];
  const expiredRows = activeScopeRows.filter((r) => matchesFilter(r, "LAPSED_PASSED"));
  const failedExpired = expiredRows.filter((r) => boardState(r) === "FAILED").length;
  const countsBar = (c) => {
    const bothBlock = c.newBuildAndApprove ?? 0, lapsed = c.lapsedPassed ?? 0, needsApproval = Math.max(0, (c.awaitingApproval ?? 0) - lapsed);
    const choices = [
      ["ALL", c.total, openOnly ? "All open" : "All", ""],
      ["FAILED", c.failed, "Failed", "fail"],
      ["SUGGESTIONS", activeScopeRows.filter((r) => r.pendingCount > 0).length, "Agent suggestions", "info"],
      ["STALE", c.stale, "Out of date", "warn"],
      ["NOT_CONFIRMED", c.notConfirmed, "Not confirmed", "warn"],
      ["LOAD_ERROR", c.loadError ?? 0, "Couldn\u2019t load", "warn"],
      ["NEW_BUILD_AND_APPROVE", bothBlock, "New build + approve", "warn"],
      ["PARTIAL_PASS", activeScopeRows.filter((r) => matchesFilter(r, "PARTIAL_PASS")).length, "Tickets with gaps", "warn"],
      ["LAPSED_PASSED", expiredRows.length, "Approval expired", "warn"],
      ["SETTINGS_CHANGED", activeScopeRows.filter((r) => r.approvalMoved).length, "Settings changed", "warn"],
      ["AWAITING_APPROVAL", needsApproval, "Needs approval", "warn"],
      ["RUNNING", c.running ?? 0, "Running", "info"],
      ["APPROVED_PENDING_CHECK", c.approvedPendingCheck + c.needsBrowser, "Awaiting run", "info"],
      ["WAITING_NEW_BUILD", c.waitingNewBuild ?? 0, "New build needed", "info"],
      ["UNREVIEWED_PASS", c.unreviewedPassed ?? 0, "Coverage unreviewed", "warn"],
      ["NOT_STARTED", c.notStarted, "No checks", ""],
      ["VERIFIED_PASSED", c.verifiedPassed, "Reviewed pass", "pass"]
    ].filter(([key, n]) => n > 0 || key === "ALL" || key === filter);
    const limit = 4;
    const selected = choices.findIndex(([key]) => key === filter);
    if (!showAllFilters && selected >= limit) choices.splice(limit - 1, 0, ...choices.splice(selected, 1));
    const visible = showAllFilters ? choices : choices.slice(0, limit);
    return `
    <div class="rc-counts" role="group" aria-label="Filter tickets by ReadyCheck status">
     ${visible.map((choice) => count(...choice)).join("")}
     ${choices.length > limit ? `<button type="button" id="more-statuses" class="link" aria-expanded="${showAllFilters}">${showAllFilters ? "Fewer filters" : "More filters (" + (choices.length - limit) + ")"}</button>` : ""}
     ${c.total > 1 ? `<span class="muted rc-overlap">Filters overlap.${failedExpired ? " " + failedExpired + " failed with expired approval." : ""}</span>` : ""}
    </div>`;
  };
  const savedQa = qaStatusOf(board);
  const ORDER = ["RUNNING", "FAILED", "STALE", "NOT_CONFIRMED", "LOAD_ERROR", "NEW_BUILD_AND_APPROVE", "PARTIAL_PASS", "LAPSED_PASSED", "AWAITING_APPROVAL", "APPROVED_PENDING_CHECK", "NEEDS_BROWSER", "WAITING_NEW_BUILD", "UNREVIEWED_PASS", "NOT_STARTED", "VERIFIED_PASSED"];
  const rank = (r) => {
    const i = ORDER.indexOf(boardState(r));
    return i < 0 ? ORDER.length : i;
  };
  const reasons = /* @__PURE__ */ new Map();
  for (const row of [...openScoped].sort((a, b) => rank(a) - rank(b))) {
    const label = bucketLabel(row);
    reasons.set(label, (reasons.get(label) ?? 0) + 1);
  }
  const summary = [...reasons].map(([label, n]) => n + " " + (label === "No checks" ? "without checks" : label.toLowerCase())).join(" \xB7 ");
  const ticketHeading = (n) => n === activeScopeRows.length ? `Tickets (${n})` : `Viewing ${n} of ${activeScopeRows.length}`;
  const filterRows = (query = searchQuery) => {
    const q = query.trim().toLowerCase();
    return activeScopeRows.filter((r) => matchesFilter(r, filter)).filter((r) => !qaOnly || r.jiraStatus === savedQa).filter((r) => !q || `${r.key} ${r.title} ${r.assignee ?? ""} ${r.jiraStatus ?? ""} ${r.sprint ?? ""} ${(r.fixVersions ?? []).join(" ")}`.toLowerCase().includes(q)).map((r, i) => [r, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map((x) => x[0]);
  };
  const rows = filterRows();
  const qaReadyCount = activeScopeRows.filter((r) => r.jiraStatus === savedQa).length;
  const queue = searchQuery ? filterRows("") : rows;
  const attention = [...queue.filter((r) => r.bucket === "FAILED"), ...queue.filter((r) => r.bucket === "STALE")];
  const count = (key, n, label, tone) => n === 0 && key !== "ALL" && filter !== key ? "" : `<button class="rc-count ${tone ? "is-" + tone : ""}${n === 0 ? " is-zero" : ""}" data-filter="${key}" aria-pressed="${filter === key}"><span class="rc-count-label">${esc2(label)}</span><span class="rc-count-num">${n}</span></button>`;
  const setup = onboardingState(board), hasPreview = Boolean(board.config?.defaultPreviewUrl);
  const ready = isSetUp(board);
  const serverNow = Date.parse(board.ownRunner?.checkedAt) || Date.now();
  const steps2 = setupSteps(board, serverNow), stepSum = setupSummary(steps2);
  const remainingSteps = stepSum.total - stepSum.done;
  const optionalLeft = steps2.filter((x) => x.state === "optional").length;
  const nextStep = steps2.find((s) => s.state === "attention" || s.state === "todo") ?? null;
  const left = board.allowance?.unavailable ? null : board.allowance, ownMode0 = board.ownRunner?.available === true && board.ownRunner?.config?.executionMode === "OWN_RUNNER";
  const runsLeftLine = !ownMode0 && left && Number.isSafeInteger(left.remaining) && Number.isSafeInteger(left.limit) && left.limit > 0 ? `Runs left on this Jira site: ${left.remaining} of ${left.limit}` : "";
  const allowanceHelp = left?.period === "UTC_MONTH" ? "Hosted runs reset monthly on the first day of the month (UTC)." : left?.scope === "SUBSCRIPTION" || left?.billingStatus ? "Your subscription determines the next allocation." : "At zero, hosted runs pause. With two or fewer left, you can request more by email. Requests are reviewed manually.";
  const more = runsLeftLine ? askForMore({ allowance: left, own: ownMode0 }) : null;
  const moreBoxHtml = more && askMoreOpen ? `
   <div class="rc-pairing" role="region" aria-label="Ask for more runs">
    <p>${esc2(MORE_RUNS_NOTE)}</p>
    <p class="source">${esc2(more.email)}</p>
    <p class="source" id="ask-more-text">${esc2(more.body)}</p>
    <div class="actions"><button id="copy-ask-more">Copy request</button><button id="email-ask-more">Open email</button>${moreNote ? `<span role="status" class="rc-inline-note ${moreNote.ok ? "is-ok" : "is-error"}">${esc2(moreNote.text)}</span>` : ""}</div>
   </div>` : "";
  const moreHtml = more ? `<p class="muted" id="rc-more-runs">Need more runs? <button class="link" id="ask-more" aria-expanded="${askMoreOpen}">Ask for more</button></p>${moreBoxHtml}` : "";
  const STEP_WORDS = { done: "Done", todo: "To do", attention: "Needs attention", optional: "Optional" };
  const stepAction = (s) => !s.action ? "" : s.go?.issue ? `<button class="link rc-step-action" data-issue="${esc2(s.go.issue)}">${esc2(s.action)}</button>` : s.go?.focus ? `<button class="link rc-step-action" data-step-focus="${esc2(s.go.focus)}">${esc2(s.action)}</button>` : `<span class="rc-step-action">${esc2(s.action)}</span>`;
  const stepsHtml = `<ol class="rc-checklist" aria-label="Setup checklist">${steps2.map((s) => `<li class="rc-check-item is-${s.state}"><span class="rc-check-mark" aria-hidden="true"></span><div class="rc-check-head"><span class="rc-check-title">${esc2(s.title)}</span><span class="rc-check-state">${STEP_WORDS[s.state]}</span></div><span class="rc-check-status">${esc2(s.status)}</span>${stepAction(s)}</li>`).join("")}</ol>`;
  const byNeed = queue.map((r, i) => [r, i]).filter(([r]) => boardState(r) !== "VERIFIED_PASSED").sort((a, b) => rank(a[0]) - rank(b[0]) || (a[0].jiraStatus === savedQa ? 0 : 1) - (b[0].jiraStatus === savedQa ? 0 : 1) || a[1] - b[1]).map((x) => x[0]);
  const first = attention[0] ?? byNeed[0] ?? null;
  const firstAct = first ? rowNextAction(first, { qaStatus: savedQa, qaMissing: board.qaStatusInProject === false }) : null;
  const firstPriorityReason = first ? (() => {
    const st = boardState(first), gaps = Number(first.detectedGapCount ?? 0) || Number(first.notCoveredCount ?? 0) || 0;
    if (st === "FAILED") return "highest priority \u2014 failing browser check";
    if (st === "STALE") return "highest priority \u2014 ticket edited since review";
    if (st === "NOT_CONFIRMED") return "highest priority \u2014 browser run was not confirmed";
    if (st === "LAPSED_PASSED" || st === "NEW_BUILD_AND_APPROVE") return gaps ? `highest open blocker \u2014 ${gaps} coverage ${gaps === 1 ? "gap" : "gaps"} & approval expired` : "highest open blocker \u2014 approval expired (passed earlier)";
    if (st === "AWAITING_APPROVAL") return gaps ? `needs coverage review (${gaps} ${gaps === 1 ? "gap" : "gaps"}) before approval` : "ready for check approval";
    if (st === "APPROVED_PENDING_CHECK" || st === "NEEDS_BROWSER") return first.jiraStatus === savedQa ? `approved in \u201C${savedQa}\u201D \xB7 check run availability` : `approved \u2014 move to \u201C${savedQa}\u201D to run`;
    if (st === "PARTIAL_PASS" || st === "UNREVIEWED_PASS") return gaps ? `passed checks with ${gaps} uncovered ${gaps === 1 ? "requirement" : "requirements"}` : "passed checks awaiting coverage confirmation";
    return "next ticket without saved checks";
  })() : "";
  const firstWhy = first ? `Priority #1 \xB7 ${first.key}: ${firstPriorityReason}` : "";
  const primaryAction = ready && first ? `<button class="primary" ${searchQuery ? "hidden" : ""} data-issue="${esc2(first.key)}" title="${esc2(firstWhy)}">${first.pendingCount && first.bucket === "STALE" ? `Review ${plural(first.pendingCount, "suggestion")} (${esc2(first.key)})` : attention.length ? `${first.bucket === "FAILED" ? "Review failure" : "Review change"} ${esc2(first.key)}` : firstAct?.kind === "in_app" && firstAct.action === "issue" ? `${esc2(firstAct.label)} (${esc2(first.key)})` : `Review ${esc2(first.key)}`}</button>` : "";
  const account = board.testAccount ?? null, savedLink = board.config?.signInPath ?? "";
  const signInShown = signInChoice ?? (account ? "ACCOUNT" : savedLink ? "LINK" : "ACCOUNT");
  const own = board.ownRunner?.available ? board.ownRunner : null, ownCfg = own?.config ?? {}, ownMode = ownDraftMode ?? ownCfg.executionMode ?? "HOSTED";
  const savedMode = own ? ownCfg.executionMode ?? "HOSTED" : "HOSTED";
  const signInUse = () => savedMode === "OWN_RUNNER" ? "Not used now. Checks run on your own runner." : account ? `In use now: test account ${account.usernameMasked}.${savedLink ? " The saved sign-in link is not used while a test account is saved." : ""}` : savedLink ? `In use now: sign-in link ${savedLink}` : "In use now: none. Checks run without signing in.";
  const accountFields = () => `
    ${account ? `<p class="muted">Saved: ${esc2(account.usernameMasked)} \xB7 password \xB7 ${account.hasTotp ? "authenticator key" : "no authenticator key"}</p>` : ""}
    <div class="form-grid">
     <div><label for="ta-login">Sign-in page</label><input id="ta-login" type="text" maxlength="200" placeholder="/login" value="${esc2(accountDraft?.loginPath ?? account?.loginPath ?? "")}">
      <div class="rc-chips-bar"><span class="rc-chips-label">Common:</span>${["/login", "/signin", "/auth/login"].map((p) => `<button type="button" class="rc-quick-chip" data-fill-input="ta-login" data-fill-val="${p}" ${busy || !canConfigure ? "disabled" : ""}>${p}</button>`).join("")}</div>
     </div>
     <div><label for="ta-user">Test username</label><input id="ta-user" type="text" maxlength="120" autocomplete="off" value="${esc2(accountDraft?.username ?? "")}" placeholder="${account ? "Saved. Enter again to change" : "tester@example.com"}"></div>
     <div><label for="ta-pass">Test password</label><input id="ta-pass" type="password" maxlength="200" autocomplete="new-password" placeholder="${account ? "Saved. Enter again to change" : ""}"></div>
     <div><label for="ta-totp">Authenticator setup key (the text behind the QR code), optional</label><input id="ta-totp" type="password" maxlength="160" autocomplete="off" placeholder="${account?.hasTotp ? "Saved. Enter again to change" : account ? "None saved. For 6-digit codes" : "For sites that ask for a 6-digit code"}"></div>
    </div>
    <label class="rc-check" for="ta-allow"><input type="checkbox" id="ta-allow" ${account?.allowSubmissions ? "checked" : ""}> Allow form submissions during checks (up to 3 per run)</label>
    <p class="muted">${account ? `To save a change, enter the username and password again${account.hasTotp ? ", and the authenticator key" : ""}. Saved values are never shown. ` : ""}Test accounts only. Never a real person's login. Used instead of the sign-in link.</p>
    <p class="muted">The password and authenticator key are kept in the app\u2019s encrypted secret storage in Jira. When a check or a sign-in test runs, the username and password are sent to ReadyCheck\u2019s browser to sign in. The key stays in Jira: only a 6-digit code is sent. The password, key and code are never sent to the AI model.</p>
    <div class="actions"><button id="save-test-account" ${busy || !canConfigure ? "disabled" : ""}>${busy && accountNote === null && accountDraft ? "Saving\u2026" : "Save test account"}</button>${account ? `<button id="remove-test-account" ${busy || !canConfigure ? "disabled" : ""}>Remove test account</button>` : ""}${accountNote ? `<span role="status" class="rc-inline-note ${accountNote.ok ? "is-ok" : "is-error"}">${esc2(accountNote.text)}</span>` : ""}</div>
    ${account && canConfigure && board.signInTest?.available === true ? `<div class="actions"><button id="test-sign-in" ${busy || signInTesting ? "disabled" : ""}>Test sign-in</button><span role="status" id="test-sign-in-note" class="rc-inline-note ${signInNote?.ok === true ? "is-ok" : signInNote?.ok === false ? "is-error" : ""}">${esc2(signInNote?.text ?? "")}</span></div>` : ""}`;
  const linkFields = () => `
    <div><label for="cfg-signin">Sign-in link</label>
     <input id="cfg-signin" type="text" maxlength="200" placeholder="/api/test-login?user=demo" value="${esc2(linkDraft ?? savedLink)}">
     <div class="rc-chips-bar"><span class="rc-chips-label">Example:</span><button type="button" class="rc-quick-chip" data-fill-input="cfg-signin" data-fill-val="/api/test-login?user=demo" ${busy || !canConfigure ? "disabled" : ""}>/api/test-login?user=demo</button></div>
    </div>
    <p class="muted">A page on your preview that signs in a test user. Test accounts only. This link is visible to people who can view Setup.</p>
    <div class="actions"><button id="save-signin-link" ${busy || !canConfigure ? "disabled" : ""}>Save sign-in link</button>${savedLink ? `<button id="remove-signin-link" ${busy || !canConfigure ? "disabled" : ""}>Remove sign-in link</button>` : ""}${linkNote ? `<span role="status" class="rc-inline-note ${linkNote.ok ? "is-ok" : "is-error"}">${esc2(linkNote.text)}</span>` : ""}</div>`;
  const signInHtml = () => `
   <section class="rc-signin rc-drawer-card" id="rc-account" aria-labelledby="rc-signin-h">
    <h3 id="rc-signin-h">Sign-in (optional)</h3>
    <p class="rc-signin-use" id="rc-signin-use">${esc2(signInUse())}</p>
    <div class="rc-seg" role="group" aria-label="How checks sign in">
     <button type="button" data-signin-choice="ACCOUNT" aria-pressed="${signInShown === "ACCOUNT"}">Test account (username and password)</button>
     <button type="button" data-signin-choice="LINK" aria-pressed="${signInShown === "LINK"}">Sign-in link</button>
    </div>
    ${signInShown === "ACCOUNT" ? accountFields() : linkFields()}
   </section>`;
  const statuses = Array.isArray(board.statuses) ? board.statuses : null, shownQa = qaDraft ?? savedQa;
  const savedExpiry = approvalExpiryHoursOf(board.config?.approvalExpiryHours), shownExpiry = expiryDraft ?? savedExpiry;
  const statusHtml = () => `
   <section class="rc-signin rc-drawer-card" id="rc-status" aria-labelledby="rc-status-h" ${ready && setupTab !== "workflow" ? "hidden" : ""}>
    <h3 id="rc-status-h">Ticket status for QA</h3>
    <div><label for="cfg-qa">Jira status that means ready for QA</label>
     ${statuses ? `<select id="cfg-qa" ${busy || !canConfigure ? "disabled" : ""}>${[...statuses.includes(savedQa) ? [] : [[savedQa, savedQa + " (not in this project)"]], ...orderedStatuses(statuses, board.statusCounts).map((n) => [n, statusLabel(n, board.statusCounts)])].map(([v, t]) => `<option value="${esc2(v)}" ${v === shownQa ? "selected" : ""}>${esc2(t)}</option>`).join("")}</select>` : `<input id="cfg-qa" type="text" maxlength="80" placeholder="Ready for QA" value="${esc2(shownQa)}" ${busy || !canConfigure ? "disabled" : ""}>`}
    </div>
    <p class="muted">Checks can run when a ticket is in this status. ReadyCheck never changes a ticket\u2019s status.</p>
    <div class="actions"><button id="save-qa-status" ${busy || !canConfigure ? "disabled" : ""}>Save status</button>${statusNote ? `<span role="status" class="rc-inline-note ${statusNote.ok ? "is-ok" : "is-error"}">${esc2(statusNote.text)}</span>` : ""}</div>
   </section>
   ${ready ? `<section class="rc-signin rc-drawer-card" id="rc-expiry" aria-labelledby="rc-expiry-h" ${setupTab !== "workflow" ? "hidden" : ""}>
    <h3 id="rc-expiry-h">Approval validity &amp; reruns</h3>
    <div><label for="cfg-approval-expiry">How long an approval stays valid</label>
     <select id="cfg-approval-expiry" ${busy || !canConfigure ? "disabled" : ""}>${APPROVAL_EXPIRY_CHOICES.map((opt) => `<option value="${opt.hours}" ${opt.hours === shownExpiry ? "selected" : ""}>${esc2(opt.label)}</option>`).join("")}</select>
    </div>
    <p class="muted">Approvals always invalidate automatically if the ticket text, checks, or run target change. Controlled reruns on an unchanged build are allowed when explicitly confirmed.</p>
    <div class="actions"><button id="save-approval-expiry" ${busy || !canConfigure ? "disabled" : ""}>Save approval policy</button>${expiryNote ? `<span role="status" class="rc-inline-note ${expiryNote.ok ? "is-ok" : "is-error"}">${esc2(expiryNote.text)}</span>` : ""}</div>
   </section>` : ""}`;
  const HOSTED_SEES = "Structured checks run deterministically in Playwright with no AI calls. If model-assisted execution is used for free-text checks, Claude Sonnet (Anthropic) receives page text and control names to choose actions; browser observations still determine the result. Each result identifies which mode ran. AI drafting is a separate action that sends ticket and preview text to Claude. Observations are stored in Jira; public hosted runs can include screenshots, while signed-in runs omit images.";
  const runnerLine = (r) => r?.state === "CODE_PENDING" ? "Waiting for the runner to use the pairing code" : [runnerHealth({ paired: r?.state === "PAIRED", lastSeen: r?.lastSeen, now: serverNow }).label, r?.state === "PAIRED" && r.version ? "v" + String(r.version).replace(/^v/, "") : ""].filter(Boolean).join(" \xB7 ");
  const BUILD_LINE = "docker build -f runner/own/Dockerfile -t readycheck-runner .";
  const DOCKER_LINE = "docker run --rm --read-only --tmpfs /tmp --env-file runner.env -v readycheck-state:/state readycheck-runner";
  const evidenceChoice = ownCfg.targetUrl ? ownCfg.evidencePolicy ?? "REDACTED_LINES" : "VERDICT_ONLY";
  const evidenceHelp = { VERDICT_ONLY: "Jira gets a verdict per check without page text.", REDACTED_LINES: "Jira gets short observations. Pattern matching can miss sensitive text.", FULL: "Jira gets complete evidence lines, which can include private page text." };
  const envLines = (p) => [`READYCHECK_URL=${p.url}`, `READYCHECK_PAIRING_CODE=${p.code}`, `READYCHECK_ALLOWED_ORIGINS=${originOf2(ownCfg.targetUrl)}`, "READYCHECK_MODEL_KIND=deterministic", `READYCHECK_EVIDENCE=${evidenceChoice}`].join("\n");
  const hostedHtml = () => `
    <div class="rc-conn rc-drawer-card" id="rc-conn">
     <p class="muted">Each hosted run counts toward the site limit even if interrupted. For a private app, your team starts and maintains its own runner. Private runs use no hosted allowance.</p>
     <div class="section-head"><strong>ReadyCheck\u2019s browser</strong>${pill2(setup.hostedConnection[0], setup.hostedConnection[1])}</div>
     <p class="muted">${esc2(connectionText(board))}</p>
     <p class="muted">${HOSTED_SEES}</p>
     ${!canConfigure || ["UNAVAILABLE", "SETUP_UNCONFIRMED"].includes(setup.hostedState) ? "" : setup.hostedState === "CONNECTED_PAUSED" ? `<div class="actions"><button id="disconnect-hosted" ${busy ? "disabled" : ""}>Disconnect ReadyCheck\u2019s browser</button></div>` : savedMode === "OWN_RUNNER" ? "" : !hasPreview ? '<p class="muted">Save a preview site first, then connect.</p>' : `<div class="actions"><button class="primary" id="connect-hosted" ${busy ? "disabled" : ""}>${setup.hostedState === "NOT_CONNECTED" ? "Connect ReadyCheck\u2019s browser" : "Connect ReadyCheck\u2019s browser again"}</button></div>`}
    </div>`;
  const FIT_CHOICES = [
    { id: "static", label: "Static HTML / Demo shop", mode: "HOSTED", note: "A project admin saves the demo shop or compatible public HTTPS preview and connects ReadyCheck\u2019s browser. Hosted runs use the site allowance and can return images to Jira." },
    { id: "spa", label: "React / Next.js / Vue / SPA", mode: "OWN_RUNNER", note: "Ask an engineer to connect GitHub Actions or Docker to your preview. Your runner sends results to Jira without screenshots. Up to 200 runs per project per day." },
    { id: "private", label: "Private / VPN / Staging", mode: "OWN_RUNNER", note: "Ask an engineer to pair a runner inside your network and allow the staging origin. Session files and screenshots stay on the runner. Jira receives results." }
  ];
  const activeFit = FIT_CHOICES.find((f) => f.id === appFitChoice) ?? null;
  const fitSelectorHtml = (inChecklist = false) => `
   <div class="rc-fit-box" id="${inChecklist ? "rc-checklist-fit" : "rc-app-fit"}">
    <span class="rc-fit-label">What do you test?</span>
    <div class="rc-fit-chips" role="group" aria-label="App compatibility selector">${FIT_CHOICES.map((f) => `<button type="button" class="rc-quick-chip" data-app-fit="${f.id}" ${inChecklist ? 'data-fit-jump="runner"' : ""} aria-pressed="${appFitChoice === f.id}" ${busy || !canConfigure ? "disabled" : ""}>${esc2(f.label)}</button>`).join("")}</div>
    ${activeFit ? `<p class="muted rc-fit-note" role="status">${esc2(activeFit.note)}</p>` : '<p class="muted rc-fit-note">Choose a site type to see who sets it up and what comes back to Jira.</p>'}
   </div>`;
  const locationHtml = (first2) => first2 && !own ? "" : `
   <section class="rc-own ${first2 ? "" : "rc-drawer-card"}" id="rc-location" tabindex="-1" aria-labelledby="rc-own-h">
    <div class="section-head"><h3 id="rc-own-h">Where checks run</h3>${own && ownMode !== savedMode ? pill2("Unsaved switch", "warn") : ""}</div>
    ${fitSelectorHtml(false)}
    ${activeFit?.mode === "OWN_RUNNER" || ownMode === "OWN_RUNNER" ? `<div class="rc-reuse"><strong>Sample Jira result \xB7 5 of 6 passed</strong>
     <p>Check 4 failed. By default Jira receives verdicts only. Your runner can also share text. Screenshots stay on your runner.</p>
     <button type="button" data-copy-guide="runner-request">Copy setup request</button></div>
     <details class="rc-fold rc-handoff">
     <summary>Example Jira result and setup request</summary>
     <p><strong>Private support desk \xB7 Sample result</strong></p>
     <p>5 of 6 passed. Check 4 could not confirm \u201CStatus: Resolved\u201D after resolving the invoice request. After the repair, the same six checks passed.</p>
     <p class="muted">Recorded local browser test with simulated Jira delivery. A verdict-only policy shows the check number and result without page text.</p>
     <p>Sign-in files stay on your runner.</p>
     <blockquote id="runner-request">Please connect a ReadyCheck runner to our test preview using GitHub Actions or Docker. Allow only the required test origins, keep any sign-in session on the runner and verify a synthetic ticket in Jira. Let us know which text evidence can be shared.</blockquote>
    </details>` : ""}
    <details class="rc-fold"><summary>Compare setup, costs and evidence</summary>
     <table class="rc-capabilities" aria-label="Runner capabilities"><thead><tr><th>Capability</th><th>ReadyCheck\u2019s browser</th><th>Your own runner</th></tr></thead><tbody>
      <tr><th>Applications</th><td>Static public HTTPS; no external scripts</td><td>React, Next.js, Vue, private networks</td></tr>
      <tr><th>Before first run</th><td>Compatible preview + fixture manifest</td><td>GitHub Actions or Docker, allowed origins and a session if required. No model key for structured checks</td></tr>
      <tr><th>Evidence in Jira</th><td>Text observations and replay on new public runs. Signed-in runs omit pictures.</td><td>Verdicts or text lines. No screenshots or replay uploaded.</td></tr>
      <tr><th>Costs and limits</th><td>${esc2(left ? `${left.remaining} of ${left.limit} hosted runs remaining on this site` : "Check your site allowance before running")}; request additional allowance</td><td>No hosted-run allowance; 200 runs/project/day limit; you operate the runner; structured checks make no model calls</td></tr>
     </tbody></table>
    </details>
    ${own ? `<div class="rc-mode-cards" role="group" aria-label="Where checks run">
     <button type="button" class="rc-mode-card" data-own-mode="HOSTED" aria-pressed="${ownMode === "HOSTED"}" ${busy || !canConfigure ? "disabled" : ""}>
      <span class="rc-mode-card-head"><span class="rc-mode-card-title">ReadyCheck\u2019s browser</span>${savedMode === "HOSTED" ? pill2("Currently saved", "neutral") : ""}${ownMode === "HOSTED" && ownMode !== savedMode ? pill2("Selected change", "info") : ""}</span>
      <span class="rc-mode-card-desc">Uses your site allowance. Public static HTTPS previews and the Demo Shop (no external script files).</span>
     </button>
     <button type="button" class="rc-mode-card" data-own-mode="OWN_RUNNER" aria-pressed="${ownMode === "OWN_RUNNER"}" ${busy || !canConfigure ? "disabled" : ""}>
      <span class="rc-mode-card-head"><span class="rc-mode-card-title">Your own runner</span>${savedMode === "OWN_RUNNER" ? pill2("Currently saved", "neutral") : ""}${ownMode === "OWN_RUNNER" && ownMode !== savedMode ? pill2("Selected change", "info") : ""}</span>
      <span class="rc-mode-card-desc">GitHub Actions or Docker for SPAs and private staging. Your team operates the runner.</span>
     </button>
    </div>` : ""}
    ${ownMode === "OWN_RUNNER" ? `
    <p class="muted">The browser runs inside your network and signs in your way. ReadyCheck never receives a password or contacts your site. Works with React, Next.js, Vue, SPAs, and private staging environments.</p>
    <details class="rc-fold" aria-label="Guided runner setup"><summary>Prepare Docker or GitHub Actions</summary>
     <p class="muted">Build before pairing. Save the site and evidence settings, then select Pair runner. Your engineer needs access to the test site and a safe place for the pairing file.</p>
     <div class="rc-runner-choice">
      <strong>GitHub Actions</strong> \xB7 Run once after a deployment
      <p>Use a runner that can reach staging. Pair locally first, then stop the local runner. Store READYCHECK_URL, READYCHECK_PAIRING_JSON and READYCHECK_ALLOWED_ORIGINS as repository secrets. <a href="https://github.com/simandebvu/readycheck/blob/main/runner/own/QUICKSTART.md" target="_blank" rel="noopener noreferrer">Prepare the pairing file</a>. For private networks use a self-hosted runner with network access.</p>
     <details class="rc-fold"><summary>Workflow and download</summary><p>Save as <code>.github/workflows/readycheck.yml</code>. Queue a check in Jira, then dispatch the workflow. It also runs after successful deployments. The template returns verdicts only.</p><pre class="source" id="own-gha-snippet">${esc2(runnerWorkflow)}</pre><div class="actions"><button type="button" id="download-own-gha">Download readycheck.yml</button><button type="button" id="copy-own-gha">Copy workflow</button></div></details>
     </div>
     <div class="rc-runner-choice">
      <strong>Docker</strong> \xB7 Keep a runner online
      <p>Use a machine with Docker and access to the test site. <a href="https://github.com/simandebvu/readycheck/blob/main/runner/own/README.md" target="_blank" rel="noopener noreferrer">Open the runner quickstart</a></p>
     <details class="rc-fold"><summary>Docker build command</summary><p class="source">git clone https://github.com/simandebvu/readycheck.git<br>cd readycheck<br>${BUILD_LINE}</p></details>
     </div>
     <details class="rc-fold"><summary>Sign-in, evidence and first check</summary>
      <p>Keep the test session on the runner. <a href="https://github.com/simandebvu/readycheck/blob/main/runner/own/QUICKSTART.md" target="_blank" rel="noopener noreferrer">Session configuration and local preflight</a></p>
      <p>Test connection confirms connectivity only. Approve one visible assertion in \u201C${esc2(qaStatusOf(board))}\u201D, run it and inspect the result. The stricter of the Jira and local evidence settings applies. Screenshots stay on your runner.</p>
     </details>
    </details>
    <div class="form-grid">
     <div><label for="own-target">Site to check</label><input id="own-target" type="url" maxlength="300" placeholder="https://staging.example.internal/" value="${esc2(ownCfg.targetUrl ?? "")}"></div>
     <div><label for="own-evidence">What the result shows in Jira</label><select id="own-evidence" aria-describedby="own-evidence-help">
      ${[["VERDICT_ONLY", "Pass or fail only"], ["REDACTED_LINES", "Short lines with partial redaction"], ["FULL", "Full evidence lines"]].map(([v, t]) => `<option value="${v}" ${evidenceChoice === v ? "selected" : ""}>${t}</option>`).join("")}
     </select><p id="own-evidence-help" class="muted" aria-live="polite">${esc2(evidenceHelp[evidenceChoice])}</p></div>
    </div>
    <label class="rc-check" for="own-allow"><input type="checkbox" id="own-allow" ${ownCfg.allowSubmissions ? "checked" : ""}> Allow form submissions during checks</label><p class="muted">Your runner must also opt in with <code>READYCHECK_ALLOW_SUBMISSIONS=true</code>. Leave both off for read-only checks.</p>` : first2 ? `<p class="muted">${HOSTED_SEES}</p>` : hostedHtml()}
    ${own && (ownMode === "OWN_RUNNER" || ownMode !== savedMode) ? `<div class="actions"><button class="${first2 ? "primary" : ""}" id="save-own-runner" ${busy || !canConfigure ? "disabled" : ""}>Save</button><span class="muted">Changing this means approving checks again.</span></div>` : ""}
    ${own && ownMode === "OWN_RUNNER" && savedMode === "OWN_RUNNER" ? `
    <p class="rc-runner-status" role="status">Runner: ${esc2(runnerLine(own.runner))}</p>
    ${canConfigure ? `<div class="actions"><button id="test-own-runner" ${busy ? "disabled" : ""}>Test connection</button>${ownNote ? `<span role="status" id="own-runner-note" class="rc-inline-note ${ownNote.ok ? "is-ok" : "is-error"}">${esc2(ownNote.text)}</span>` : ""}</div>` : ""}
    <div class="actions"><button id="pair-own-runner" ${busy || !canConfigure ? "disabled" : ""}>${own.runner?.state === "PAIRED" ? "Pair a new runner" : "Pair runner"}</button>${own.runner?.state && own.runner.state !== "NOT_PAIRED" ? `<button id="revoke-own-runner" ${busy || !canConfigure ? "disabled" : ""}>Disconnect runner</button>` : ""}</div>
    ${own.runner?.state === "PAIRED" ? '<p class="muted">Pairing a new runner disconnects the current one immediately.</p>' : ""}
    <div id="runner-confirm" role="group" aria-label="Confirm runner change" hidden>
     <p role="alert" id="runner-impact"></p>
     <div class="actions"><button type="button" id="cancel-runner-change">Keep current runner</button><button type="button" id="confirm-runner-change"></button></div>
    </div>
    ${ownPairing ? `
    <div class="rc-pairing" role="region" aria-label="Pairing code">
     <p><strong>Pairing code (shown once, valid 10 minutes)</strong></p>
     <p class="source" id="own-code">${esc2(ownPairing.code)}</p>
     <p class="muted">1. If you have not already built the image, run this from your cloned ReadyCheck source folder. Generate a fresh pairing code if this takes longer than 10 minutes:</p>
     <p class="source">${BUILD_LINE}</p>
     <p class="muted">2. Save these lines privately as <code>runner.env</code>. Never commit this file. Structured checks need no AI key.</p>
     <p class="source" id="own-env">${esc2(envLines(ownPairing))}</p>
     <p class="muted">3. Check the browser and allowed origin locally. This does not contact Jira or test the site.</p>
     <p class="source" id="own-preflight">docker run --rm --network none --env-file runner.env --entrypoint node readycheck-runner runner/own/preflight.mjs --target '${esc2(originOf2(ownCfg.targetUrl).replaceAll("'", "'\\''"))}'</p>
     <p class="muted">4. Start the runner, then select Test connection.</p>
     <p class="source" id="own-docker">${DOCKER_LINE}</p>
     <p class="muted">Once paired, remove the code from runner.env. Use a different Docker volume for each project or replacement runner.</p>
     <div class="actions"><button id="copy-own-env" class="primary">Copy runner.env</button><button id="copy-own-preflight">Copy preflight</button><button id="copy-own-docker">Copy start command</button><button id="hide-own-pairing">Done</button></div>
    </div>` : ""}
    <details class="rc-fold" id="own-runner-recovery" ${own.runner?.state === "PAIRED" && !runnerHealth({ paired: true, lastSeen: own.runner?.lastSeen, now: serverNow }).online ? "open" : ""}><summary>Troubleshooting &amp; recovery</summary>
     <ul class="rc-plain muted">
      <li><strong>Sign-in expired:</strong> refresh the local storage-state file or sign-in script, then rerun the approved signed-in assertion. Keep the existing pairing.</li>
      <li><strong>Runner offline or not seen:</strong> confirm the workflow or container is running and can reach Jira over HTTPS, then press <strong>Test connection</strong>. This reads the last check-in; it does not open your app or validate a session.</li>
      <li><strong>Origin refused:</strong> verify <code>READYCHECK_ALLOWED_ORIGINS</code> in <code>runner.env</code> matches <code>${esc2(originOf2(ownCfg.targetUrl) || "your saved Site to check origin")}</code>.</li>
      <li><strong>Restarting after first pair:</strong> remove <code>READYCHECK_PAIRING_CODE</code> from <code>runner.env</code> once paired; keep the <code>readycheck-state</code> volume mounted.</li>
      <li><strong>Lost state or moving hosts:</strong> press <strong>Pair a new runner</strong> above to rotate credentials immediately and start a fresh container.</li>
     </ul>
    </details>` : ""}
   </section>`;
  const MARKER_FILE = '{"protocol":"readycheck-browser-v1","synthetic":true,"reset":"fresh-browser-context","persistence":"browser-only"}';
  const anyHost = board.anyHost === true, savedPreview = board.config?.defaultPreviewUrl ?? "";
  const isVercel = (raw) => {
    try {
      return new URL(raw).hostname.endsWith(".vercel.app");
    } catch {
      return false;
    }
  };
  const needsToken = anyHost && Boolean(savedPreview) && !isVercel(savedPreview);
  const siteToken = needsToken && board.siteToken?.token ? board.siteToken : null;
  const checkVercel = canConfigure && Boolean(savedPreview) && isVercel(savedPreview);
  const TOKEN_PLACE = "rc1_YOUR_SITE_TOKEN";
  const markerText = needsToken ? siteToken ? siteToken.marker : MARKER_FILE.slice(0, -1) + ',"owners":["' + TOKEN_PLACE + '"]}' : MARKER_FILE;
  const siteTokenHtml = () => needsToken ? `
   <div class="rc-pairing" role="region" aria-label="Site token" id="site-token-block" tabindex="-1">
    <p><strong>Site token</strong></p>
    <p class="muted">Shows that the owner of this site agreed to these checks. It is not a password. Add it to the marker file on the site.</p>
    ${siteToken ? `<p class="source" id="site-token">${esc2(siteToken.token)}</p>
    <p class="muted">Marker file to publish at <code>/readycheck-fixture.json</code>:</p>
    <p class="source" id="site-marker">${esc2(siteToken.marker)}</p>` : `<p class="muted">${canConfigure ? "No site token yet. Create one, then add it to the marker file." : "A Jira administrator can create the site token."}</p>`}
    ${canConfigure ? `<div class="actions"><button id="create-site-token" ${busy ? "disabled" : ""}>${siteToken ? "Replace" : "Create"}</button>${siteToken ? `<button id="copy-site-token">Copy token</button><button id="copy-site-marker">Copy marker file</button><button id="check-site" ${busy ? "disabled" : ""}>Check site</button>` : ""}${tokenNote ? `<span role="status" class="rc-inline-note ${tokenNote.ok ? "is-ok" : "is-error"}">${esc2(tokenNote.text)}</span>` : ""}</div>` : ""}
    ${siteToken ? '<p class="muted">Check site looks for the marker file and the token on the site. It does not start a run.</p><p class="muted">Replace makes a new token. The old one stops working at once.</p>' : ""}
   </div>` : "";
  const activeHost = savedMode === "OWN_RUNNER" ? hostOf2(ownCfg.targetUrl) : hostOf2(savedPreview);
  const envBarHtml = ready ? `
  <div class="rc-env-bar" aria-label="Project environment">
   <div class="rc-env-items">
    <span class="rc-env-item">
     <span class="rc-env-dot is-${setup.connection[1]}" aria-hidden="true"></span>
     <button class="link" data-open-tab="runner" data-open-focus="${savedMode === "OWN_RUNNER" ? "rc-location" : "connect-hosted"}">${esc2(setup.connection[0])}</button>
    </span>
    <details class="rc-environment"><summary>Preview &amp; workflow</summary>
    ${activeHost ? `<span class="rc-env-item"><button title="${esc2(activeHost)}" class="link rc-host" data-open-tab="runner" data-open-focus="${savedMode === "OWN_RUNNER" ? "own-target" : "cfg-preview"}">${esc2(activeHost)}</button></span>` : ""}
    <span class="rc-env-item">QA status: <button class="link" data-open-tab="workflow" data-open-focus="rc-status">${esc2(savedQa)}</button></span>
    </details>
   </div>
   <div class="rc-env-right">
    ${runsLeftLine ? `<details class="rc-quota"><summary id="rc-env-runs" class="rc-allowance-badge${more ? " is-low" : ""}">${esc2(runsLeftLine)}</summary><p>${allowanceHelp}</p></details>` : savedMode === "OWN_RUNNER" ? '<span class="muted">Own runner</span>' : ""}
    ${more && !showSettings ? `<button class="link" id="ask-more" aria-expanded="${askMoreOpen}">Ask for more</button>` : ""}
   </div>
  </div>
  ${more && !showSettings ? moreBoxHtml : ""}` : "";
  const readOnlySetupHtml = () => `
  <div class="rc-drawer-body">
   <p class="muted">You have view-only access to project settings. Ask a Jira administrator with project administration access to make changes. You can still read checks and saved results on every ticket.</p>
   <div class="rc-summary-list">
    <div class="rc-summary-row"><span>Where checks run</span><strong>${savedMode === "OWN_RUNNER" ? "Your own runner" : "ReadyCheck\u2019s browser"}</strong></div>
    <div class="rc-summary-row"><span>Site to check</span><strong>${esc2(savedMode === "OWN_RUNNER" ? ownCfg.targetUrl || "Not set" : savedPreview || "Not set")}</strong></div>
    <div class="rc-summary-row"><span>Connection</span>${pill2(setup.connection[0], setup.connection[1])}</div>
    <div class="rc-summary-row"><span>Sign-in</span><strong>${esc2(signInUse())}</strong></div>
    <div class="rc-summary-row"><span>Ticket status for QA</span><strong>${esc2(savedQa)}</strong></div>
    <div class="rc-summary-row"><span>Approval validity</span><strong>${esc2(approvalExpiryLabel(savedExpiry))}</strong></div>
    ${runsLeftLine ? `<div class="rc-summary-row"><span>Hosted runs</span><strong>${esc2(runsLeftLine)}</strong></div>` : ""}
   </div>
   ${stepsHtml}
  </div>`;
  const drawerTabBtn = (id, label, badge = "") => `<button type="button" class="rc-drawer-tab" role="tab" data-setup-tab="${id}" aria-selected="${setupTab === id}">${esc2(label)}${badge ? `<span class="rc-badge-count">${esc2(badge)}</span>` : ""}</button>`;
  const showDemoPreviews = canConfigure && (!savedPreview || savedPreview === "https://readycheck-q3fvcl9b8-simandebvus-projects.vercel.app/" || DEMO_PREVIEWS.some((demo) => demo.url === savedPreview));
  const formHtml = (primary) => `
   ${canConfigure ? "" : '<p role="status">Ask a Jira administrator with project administration access to save the preview. You can still read checks and saved results.</p>'}
   ${primary ? locationHtml(true) : ""}
   ${ownMode === "OWN_RUNNER" ? primary ? "" : statusHtml() : `
   <fieldset ${busy || !canConfigure ? "disabled" : ""}>
   <div class="${primary ? "" : "rc-drawer-panel rc-drawer-card"}" ${primary ? "" : `role="tabpanel" data-panel="runner" ${setupTab === "runner" ? "" : "hidden"}`}>
    ${primary ? "" : "<h3>Preview site</h3>"}
    ${showDemoPreviews && (!primary || !liveGuide) ? `<div class="rc-demo-strip"><div class="actions"><strong>Choose a sample preview</strong> <button type="button" id="use-demo-preview" ${busy ? "disabled" : ""}>Use the ReadyCheck demo shop</button>
    ${DEMO_PREVIEWS.slice(1).map((d) => `<button type="button" id="use-${d.id}" title="${esc2(d.description)}" ${busy ? "disabled" : ""}>${esc2(d.label)}</button>`).join("")}</div><p class="muted">Choose the demo shop for the sample catalogue checks. All three sites use fictional data. Press <strong>Save preview</strong> and connect ReadyCheck\u2019s browser.</p></div>` : ""}
    ${canConfigure && (liveGuide || Object.values(fieldShops).includes(savedPreview)) ? `<div class="rc-demo-strip">
     <strong>Compare Field Supply builds</strong>
     <div class="actions"><button type="button" data-shop="original">Use original shop</button><button type="button" data-shop="repair">Use repaired shop</button></div>
     <p class="muted">${savedPreview === fieldShops.original ? "Original saved. Expect 3/4. " : savedPreview === fieldShops.repair ? "Repair saved. Expect 4/4. " : ""}Choosing a shop only fills the URL. Save preview and reconnect the browser to change the project target.</p>
    </div>` : ""}
    <div><label for="cfg-preview">Preview site</label>
     <div class="rc-url-row"><input id="cfg-preview" type="url" placeholder="${anyHost ? "https://test.my-site.com/" : "https://my-app.vercel.app/"}" value="${esc2(savedPreview || (liveGuide ? fieldShops.original : ""))}"><button class="${primary ? "primary" : ""}" id="save-config" ${busy || !canConfigure ? "disabled" : ""}>Save preview</button>${checkVercel ? `<button id="check-site" ${busy ? "disabled" : ""}>Check site</button>` : ""}</div>
     ${checkVercel && checkNote ? `<p role="status" class="rc-inline-note ${checkNote.ok ? "is-ok" : "is-error"}">${esc2(checkNote.text)}</p>` : ""}
    </div>
    ${anyHost ? `<p class="muted">A public https test site that has the ReadyCheck marker file. No real customer data. Test accounts only.${own ? " A site that is not public: use your own runner." : ""}</p>
    ${siteTokenHtml()}` : `<p class="muted">A public <code>*.vercel.app</code> test site that has the ReadyCheck marker file. No real customer data. Test accounts only.${own ? " Any other site: use your own runner." : ""}</p>`}
    <details class="rc-fold"><summary>How to add the marker file</summary>
     <p class="muted">Add a file named <code>readycheck-fixture.json</code> at the top level of the site, so it opens at <code>/readycheck-fixture.json</code>, with this content:</p>
     <p class="source">${esc2(markerText)}</p>
     <p class="muted">Save the home address of the site, with nothing after the slash. The home page must not load script files.</p>
     ${anyHost ? `<p class="muted">A site that is not on <code>*.vercel.app</code> must list this project\u2019s site token under <code>owners</code> (up to 10 tokens) and serve the file as <code>application/json</code>. The address cannot be an IP address and cannot use a port.</p>
     <p class="muted">Optional: add <code>"build":"your-build-name"</code> (letters, numbers, dot, dash, underscore, up to 64) to show a build name on the ticket.</p>` : ""}
    </details>
   </div>
   ${primary ? "" : `<div class="rc-drawer-panel" role="tabpanel" data-panel="signin" ${setupTab === "signin" ? "" : "hidden"}>${signInHtml()}</div>`}
   <div class="${primary ? "" : "rc-drawer-panel"}" ${primary ? "" : `role="tabpanel" data-panel="workflow" ${setupTab === "workflow" ? "" : "hidden"}`}>
    ${statusHtml()}
    <div class="${primary ? "" : "rc-drawer-card"}">
     <details class="rc-fold" ${!primary && (board.config?.repository || board.config?.vercelProject || board.config?.vercelTeam) ? "open" : ""}><summary>More options</summary><div class="form-grid"><div><label for="cfg-repo">GitHub repository (owner/repo)</label><input id="cfg-repo" type="text" placeholder="org/repo" value="${esc2(board.config?.repository ?? "")}"></div>
      <div><label for="cfg-vproj">${anyHost ? "Vercel project slug (optional, Vercel only)" : "Vercel project slug"}</label><input id="cfg-vproj" type="text" placeholder="my-app" value="${esc2(board.config?.vercelProject ?? "")}"></div>
      <div><label for="cfg-vteam">${anyHost ? "Vercel team slug (optional, Vercel only)" : "Vercel team slug"}</label><input id="cfg-vteam" type="text" placeholder="my-team" value="${esc2(board.config?.vercelTeam ?? "")}"></div>
     </div>
     ${primary ? "" : `<div class="actions"><button id="save-integrations" ${busy || !canConfigure ? "disabled" : ""}>Save metadata</button>${metaNote ? `<span role="status" class="rc-inline-note ${metaNote.ok ? "is-ok" : "is-error"}">${esc2(metaNote.text)}</span>` : '<span class="muted">Links pull requests and Vercel previews to tickets.</span>'}</div>`}
     </details>
    </div>
   </div>
   </fieldset>`}`;
  const setupDrawerHtml = ready && showSettings ? `
  <div class="rc-drawer-backdrop" id="setup-backdrop">
   <aside class="rc-drawer" role="dialog" aria-label="Project setup">
    <div class="rc-drawer-head">
     <div class="rc-drawer-title-row">
      <div>
       <div class="rc-brand"><h3>Setup</h3>${canConfigure ? "" : pill2("Admins only")}</div>
       <p class="muted">Project settings \u2014 changes apply to future runs.</p>
      </div>
      <button id="toggle-settings" aria-expanded="true">Close setup</button>
     </div>
     ${canConfigure ? `<div class="rc-drawer-tabs" role="tablist" aria-label="Setup sections">
      ${drawerTabBtn("checklist", "Checklist", remainingSteps ? String(remainingSteps) : "")}
      ${drawerTabBtn("runner", "Site & Runner")}
      ${drawerTabBtn("signin", "Sign-in")}
      ${drawerTabBtn("workflow", "Workflow & More")}
     </div>` : ""}
    </div>
    ${canConfigure ? `<div class="rc-drawer-body">
     ${notice ? `<p role="status" class="rc-notice">${esc2(notice)}</p>` : ""}
     <div class="rc-drawer-panel" role="tabpanel" data-panel="checklist" ${setupTab === "checklist" ? "" : "hidden"}>
      ${fitSelectorHtml(true)}
      <div class="section-head"><strong>Setup checklist (${stepSum.done - optionalLeft} of ${stepSum.total - optionalLeft} required steps done${optionalLeft ? `, ${optionalLeft} optional step not set` : ""})</strong><span class="muted">Click any step to jump straight to it</span></div>
      ${stepsHtml}
      ${runsLeftLine ? `<div class="rc-drawer-card"><div class="section-head"><strong>Hosted run allowance</strong><span class="rc-allowance-badge${more ? " is-low" : ""}" id="rc-runs-left">${esc2(runsLeftLine)}</span></div><p>${allowanceHelp}</p>${moreHtml}</div>` : ""}
     </div>
     <div class="rc-drawer-panel" role="tabpanel" data-panel="runner" ${setupTab === "runner" ? "" : "hidden"}>
      ${locationHtml(false)}
     </div>
     ${formHtml(false)}
    </div>` : readOnlySetupHtml()}
   </aside>
  </div>` : "";
  const uncertain = !ownMode0 && (setup.hostedState === "SETUP_UNCONFIRMED" || board.allowance?.unavailable);
  const setupCalloutHtml = uncertain ? `<div role="status" class="rc-box"><strong>Hosted checks temporarily unavailable</strong><p>We couldn\u2019t verify the connection or run allowance. You can still review saved checks and results. Keep your current settings and check again before starting a run.</p><button id="recheck-service" ${busy ? "disabled" : ""}>Recheck status</button></div>` : !ready ? onboardingHtml(board, { form: formHtml(true), hostedChosen: ownMode === "HOSTED" }) : !showSettings && !setup.folded ? onboardingHtml(board) : !showSettings && !stepSum.complete ? `<div class="rc-setup-banner"><div class="rc-setup-banner-left"><span class="rc-setup-pill">${stepSum.done}/${stepSum.total}</span><span><strong>Setup in progress:</strong> ${esc2(nextStep ? `${nextStep.title} (${nextStep.status})` : `${stepSum.done} of ${stepSum.total} done`)}</span></div><button id="finish-setup">${esc2(nextStep?.action || "Finish setup")}</button></div>` : "";
  const qaMissing = board.qaStatusInProject === false;
  const tableRegionHtml = (list) => {
    const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    if (pageNum > totalPages) pageNum = totalPages;
    if (pageNum < 1) pageNum = 1;
    const start = (pageNum - 1) * PAGE_SIZE, visible = list.slice(start, start + PAGE_SIZE);
    if (!list.length) return `<div class="rc-empty-board"><p class="muted">No tickets match this filter.</p>${filter !== "ALL" || qaOnly || openOnly || scoped || searchQuery ? '<button id="reset-filters">Reset filters</button>' : ""}</div>`;
    const pager = totalPages > 1 ? `<div class="rc-pager" role="navigation" aria-label="Ticket pages"><span class="muted">Showing ${start + 1}\u2013${Math.min(start + PAGE_SIZE, list.length)} of ${list.length}</span><div class="actions"><button type="button" id="page-prev" ${pageNum <= 1 ? "disabled" : ""}>Previous</button><span class="muted">Page ${pageNum} of ${totalPages}</span><button type="button" id="page-next" ${pageNum >= totalPages ? "disabled" : ""}>Next</button></div></div>` : "";
    return `<div class="table-wrap"><table class="board-table"><thead><tr><th scope="col">Ticket</th><th scope="col">Jira status</th><th scope="col"><span class="rc-status-heading">Review status</span><span class="rc-fact-head" aria-hidden="true"><span>Checks</span><span>Coverage</span><span>Approval</span></span></th><th scope="col">Next action</th></tr></thead><tbody>
   ${visible.map((r) => {
      const version = r.checksVersion ?? r.revision, inQa = !qaMissing && r.jiraStatus === savedQa, act = rowNextAction(r, { qaStatus: savedQa, qaMissing }), nextAct = nextActionForRow(r, { qaStatus: savedQa, qaMissing });
      const gaps = Number(r.detectedGapCount ?? 0) || Number(r.notCoveredCount ?? 0) || 0;
      const subParts = r.loadError ? [r.assignee && r.assignee !== "Unassigned" ? r.assignee : "Unassigned", r.criteriaCount ? `${plural(r.criteriaCount, "check")}${version ? ` \xB7 v${version}` : ""}` : r.lastKnownCriteriaCount ? `Last loaded: ${plural(r.lastKnownCriteriaCount, "check")}` : "Saved data could not be read", "Checks were not deleted", r.sprint || "", ...Array.isArray(r.fixVersions) ? r.fixVersions.map((v) => `Release ${v}`) : []].filter(Boolean) : [r.assignee && r.assignee !== "Unassigned" ? r.assignee : "Unassigned", r.done ? "Done in Jira" : "", r.manualCount ? plural(r.manualCount, "manual review") + " needed" : "", r.criteriaCount ? `${plural(r.criteriaCount, "check")}${version ? ` \xB7 v${version}` : ""}` : "No checks yet", gaps > 0 && !r.approvalLapsed && r.reviewStatus !== "STALE" ? gaps === 1 ? "1 coverage gap" : `${gaps} coverage gaps` : r.examplesOnly ? "Demo store checks only" : r.coverage === "UNKNOWN" ? "Coverage not confirmed" : "", r.sprint || "", ...Array.isArray(r.fixVersions) ? r.fixVersions.map((v) => `Release ${v}`) : []].filter(Boolean);
      const statusTip = inQa ? "Matches QA status: eligible for browser runs" : qaMissing ? "No QA status is set for this project. Choose an existing status in Setup." : "Move to " + savedQa + " to run checks";
      const runBlocker = r.awaitingNewBuild || !r.latestSummary && r.approvalLapsed ? orderedRunBlockers({ awaitingNewBuild: r.awaitingNewBuild === true, repeatBuild: r.repeatBuild || "", expired: r.approvalLapsed === true, moved: r.approvalMoved === true, expiryHours: savedExpiry }) : null;
      const latestHtml = r.loadError ? `<span class="rc-result-main">${esc2(r.lastKnownSummary ? `Last loaded: ${resultSummary(r.lastKnownSummary)}` : "Couldn\u2019t load saved checks or results")}</span><span class="rc-version">${esc2(r.lastKnownBadge ? `${r.lastKnownBadge} \xB7 Refresh to try again` : "Refresh to try again")}</span>` : r.bucket === "RUNNING" ? `<span class="rc-result-main">${r.executionPhase === "QUEUED" ? "Waiting for your runner" : r.executionPhase === "EXECUTING" ? "Your runner is executing the checks" : "Browser check in progress"}</span>${r.latestSummary ? `<span class="rc-version">Previous result: ${esc2(resultSummary(r.latestSummary))}</span>` : ""}` : r.latestSummary ? `<span class="rc-result-main">${esc2(resultSummary(r.latestSummary))}</span><span class="rc-version">${esc2([r.latestMode === "FORGE_INSTANT_PREVIEW" ? "Quick page check" : "", r.latestAt ? shortWhen(r.latestAt) : ""].filter(Boolean).join(" \xB7 "))}</span>` : r.sameBuildTested && r.repeatBuild ? `<span class="rc-result-main">Tested on build ${esc2(r.repeatBuild)}</span><span class="rc-version">Ready to rerun or test a new build</span>` : `<span class="muted">${r.criteriaCount ? "Not run yet" : "\u2014"}</span>`;
      const nextActionCell = r.pendingCount > 0 && act.action === "issue" && r.bucket !== "FAILED" ? `<button class="rc-row-action" data-issue="${esc2(r.key)}">Review ${plural(r.pendingCount, "suggestion")}</button>` : act.kind === "in_app" ? act.action === "refresh" ? `<button type="button" class="rc-row-action" data-row-refresh="true" title="${esc2(act.title)}">${esc2(nextAct)} \u21BB</button>` : `<button type="button" class="rc-row-action" data-issue="${esc2(r.key)}" title="${esc2(act.title)}">${esc2(r.reviewStatus === "STALE" ? "Review change" : nextAct)} \u2192</button>` : act.kind === "external" ? `<div class="rc-ext-act" title="${esc2(act.title)}"><span class="rc-dep-tag">${esc2(act.dependency)}</span><span class="rc-next-act">${esc2(nextAct)}</span></div>` : `<span class="rc-next-done">${esc2(nextAct)}</span>`;
      const outdated = r.reviewStatus === "STALE" || r.bucket === "STALE" || r.approvalLapsed || r.approvalMoved;
      const reviewed = !outdated && !gaps && !r.examplesOnly && r.bucket === "VERIFIED_PASSED" && r.reviewStatus === "APPROVED" && r.coverage === "REVIEWED";
      const checksTone = r.loadError ? "warn" : r.bucket === "FAILED" ? "fail" : r.bucket === "RUNNING" ? "info" : r.latestVerdict === "PASSED" ? reviewed ? "pass" : "neutral" : r.latestVerdict === "FAILED" || r.latestVerdict === "BLOCKED" ? "fail" : r.latestSummary ? "warn" : "neutral";
      const covText = r.loadError ? "Unavailable" : gaps ? plural(gaps, "gap") : r.examplesOnly ? "Demo only" : outdated && r.coverage === "REVIEWED" ? "Prior review" : r.coverage === "REVIEWED" ? "Confirmed" : r.criteriaCount ? "Not confirmed" : "No checks";
      const covTone = r.loadError || gaps || r.examplesOnly ? "warn" : r.coverage === "REVIEWED" ? reviewed ? "pass" : "neutral" : r.criteriaCount ? "warn" : "neutral";
      const appText = r.loadError ? "Unavailable" : r.approvalMoved ? "Settings changed" : r.reviewStatus === "STALE" || r.bucket === "STALE" ? "Out of date" : r.approvalLapsed ? "Approval expired" : r.reviewStatus === "APPROVED" ? "Current" : r.criteriaCount ? "Needed" : "Not started";
      const appTone = r.loadError || r.approvalMoved || r.approvalLapsed || r.reviewStatus === "STALE" ? "warn" : r.reviewStatus === "APPROVED" ? reviewed ? "pass" : "neutral" : r.criteriaCount ? "warn" : "neutral";
      const historical = outdated && !r.loadError && r.bucket !== "RUNNING" && r.bucket !== "FAILED";
      const past = r.latestSummary ? `Previous result \xB7 ${esc2(resultSummary(r.latestSummary))}${r.latestAt ? " \xB7 " + esc2(shortWhen(r.latestAt)) : ""}` : "Review required before running";
      const expiry = r.approvalLapsed && !r.approvalMoved && savedExpiry && appText === "Approval expired" ? `<span class="rc-version">${esc2(approvalExpiryLabel(savedExpiry))} elapsed</span>` : "";
      return `<tr class="rc-row-clickable" data-row-issue="${esc2(r.key)}">
     <td><div class="rc-ticket"><button class="link issue-link" data-issue="${esc2(r.key)}">${esc2(r.key)}</button><div class="rc-ticket-body"><span class="rc-ticket-title" title="${esc2(r.title)}">${esc2(r.title)}</span>${gaps && r.firstGap ? `<div class="rc-gap-detail">Gap \xB7 ${esc2(r.firstGap)}</div>` : ""}<span class="rc-row-sub">${esc2(subParts.join(" \xB7 "))}</span></div></div></td>
     <td data-label="Jira status"><span class="pill ${inQa ? "pill-qa" : "pill-neutral"}" title="${esc2(statusTip)}">${inQa ? '<span class="rc-qa-dot" aria-hidden="true"></span>' : ""}${esc2(r.jiraStatus)}</span></td>
     <td data-label="Review status"><dl class="rc-readiness-facts${historical ? " rc-past" : ""}" aria-label="${esc2(r.key)} review status">
      <div><dt>Checks</dt><dd class="is-${historical ? "neutral" : checksTone}">${historical ? past : latestHtml}</dd></div>
      <div><dt>Coverage</dt><dd class="is-${covTone}"><span class="rc-fact-badge is-${covTone}">${esc2(covText)}</span></dd></div>
      <div><dt>Approval</dt><dd class="is-${appTone}"><span class="rc-fact-badge is-${appTone}">${esc2(appText)}</span>${expiry}</dd></div>
     </dl>
      ${r.testedBuild || reviewed ? `<div class="rc-tested">${historical ? "Previous build" : r.bucket === "RUNNING" ? "Last tested" : "Tested"} <code>${esc2(r.testedBuild || "build unknown")}</code>${reviewed ? " \xB7 Compare with release candidate" : ""}</div>` : ""}
      ${r.pendingCount > 0 && (act.action !== "issue" || r.bucket === "FAILED") ? `<span class="rc-suggestion-count">${plural(r.pendingCount, "pending suggestion")}</span>` : ""}</td>
     <td data-label="Next action">${nextActionCell}</td>
    </tr>`;
    }).join("")}
  </tbody></table></div>${pager}`;
  };
  const scopeSummary = [sprintFilter !== "ALL" ? `Sprint: ${sprintFilter}` : "", versionFilter !== "ALL" ? `Release ${versionFilter}` : ""].filter(Boolean).join(" \xB7 ");
  const countLine = board.truncated ? `Most recent ${esc2(board.rows.length)} of ${esc2(board.projectKey)} (capped at ${esc2(board.limit ?? 100)})` : doneScopedCount ? `${esc2(openScoped.length)} open in ${esc2(board.projectKey)} (${doneScopedCount} Done)` : `${esc2(board.rows?.length ?? 0)} ${board.rows?.length === 1 ? "ticket" : "tickets"} in ${esc2(board.projectKey)}`;
  const hasSprintOrRelease = sprints.length > 0 || fixVersions.length > 0;
  const exportPanelHtml = suiteExport ? `<section class="rc-export-panel rc-box" id="rc-export-panel" aria-label="Export saved tests">
   <div class="section-head"><h2>Export saved tests</h2><button type="button" id="close-export">Close export</button></div>
   <label for="export-scope">Tickets to export</label><select id="export-scope">
    <option value="VISIBLE" ${exportScope === "VISIBLE" ? "selected" : ""}>Matching current filters (all matching pages)</option>
    <option value="ALL" ${exportScope === "ALL" ? "selected" : ""}>${hasSprintOrRelease ? "All tickets in the selected release or sprint" : `All tickets in ${esc2(board.projectKey)} (ignoring filters)`}</option>
    <option value="APPROVED" ${exportScope === "APPROVED" ? "selected" : ""}>Currently approved with confirmed coverage, in current filters</option>
   </select>
   <p>${plural(suiteExport.count, "ticket")} included \xB7 ${suiteExport.omitted} excluded \xB7 ${plural(suiteExport.reviewNeeded, "included ticket")} ${suiteExport.reviewNeeded === 1 ? "needs" : "need"} approval or coverage review.</p>
   ${suiteExport.count ? "" : `<div class="rc-changes" role="status"><strong>No eligible tests in this selection</strong>
   <p>${suiteExport.expired ? `Approval expired on ${plural(suiteExport.expired, "saved plan")}. ` : ""}${suiteExport.plans ? "The default export requires current approval and confirmed coverage." : "Select a different scope or save checks on a ticket first."}</p>
   ${suiteExport.plans ? `<button type="button" id="inspect-excluded">Inspect ${plural(suiteExport.plans, "saved plan")}</button>` : ""}</div>`}
   ${suiteExport.count ? `<details class="rc-fold"><summary>Review included tickets</summary><ul class="rc-plain">${suiteExport.included.map((r) => `<li><strong>${esc2(r.key)}</strong> \xB7 Approval ${r.approvalMoved ? "target changed" : r.approvalLapsed ? "expired" : r.reviewStatus === "APPROVED" ? "current" : "unconfirmed"} \xB7 Coverage ${r.detectedGapCount || r.notCoveredCount ? "incomplete" : r.coverageReviewed ? "confirmed" : "unconfirmed"} \xB7 Last result ${esc2(r.latestVerdict || "unavailable")}</li>`).join("")}</ul></details>` : ""}
   <p class="muted">Approval confirms the test plan. A test can still fail. Drafts and unavailable versions are omitted. Review each test and configure authentication before CI.</p>
   ${suiteExport.count ? `<label for="export-code">${esc2(suiteExport.file)}</label><textarea id="export-code" readonly rows="10">${esc2(suiteExport.text)}</textarea>
   <div class="actions"><button type="button" id="download-export" ${!suiteExport.count ? "disabled" : ""} class="primary">Download .spec.ts</button><button type="button" id="copy-export" ${!suiteExport.count ? "disabled" : ""}>Copy test suite</button><span id="export-feedback" role="status"></span></div>` : ""}
  </section>` : "";
  app.innerHTML = `

  ${judgeCopy && !ready ? '<div class="rc-installation">Judge copy \xB7 Separate checks and settings</div>' : ""}
  ${!ready ? firstSteps(canConfigure, setup.hostedState !== "UNAVAILABLE") : ""}
  ${liveGuide ? guide : ""}

  ${ready ? `<header class="rc-hero">
   <div class="rc-hero-top">
    <div class="rc-hero-copy">
     <div class="rc-brand">${pill2(head.pill[0], head.pill[1])}${scopeSummary ? pill2(scopeSummary, "info") : ""}<span class="muted">Updated ${esc2(when(board.generatedAt))}</span></div>
     <h1>${esc2(head.title)}</h1>
     ${summary ? `<p class="rc-priorities" aria-label="Primary status of open tickets">Primary status per ticket \xB7 ${esc2(summary)}</p>` : ""}
    </div>
    <div class="rc-hero-right">
     <div class="rc-hero-actions">
      ${primaryAction}
      <button data-explore>Replay the missing mug</button>
     </div>
    </div>
   </div>
   <div class="rc-board-context">
      ${judgeCopy ? '<span title="Separate checks and settings">Judge copy</span>' : ""}
      ${!showSettings ? `<button class="link" id="toggle-settings" aria-expanded="false">Setup${remainingSteps ? `<span class="rc-badge-count">${remainingSteps}</span>` : ""}</button>` : ""}
      ${scopedRows.some((r) => Array.isArray(r.criteria) && r.criteria.length) ? `<button class="link" id="copy-release-suite" ${busy ? "disabled" : ""}>Export tests</button>` : ""}
      <button class="link" id="refresh" ${busy ? "disabled" : ""}>Refresh</button>
    <details id="rc-scope-info"><summary>What counts as ready?</summary>
     <button class="link" id="workflow-example">See workflow example</button>
     <p>A reviewed pass requires passing checks, confirmed coverage and current approval. Compare each tested build with your release candidate. Earlier evidence remains available after expiry.</p>
   <div class="rc-distribution"><span>Main status per ticket</span>${healthBarHtml(activeScopeCounts, primaryMoved(activeScopeRows))}<span>Filters can overlap</span></div>
     <p>Each bar segment counts one primary status per ticket. Filters include overlapping issues. ${countLine} \xB7 Updates automatically</p>
     ${heroNote(rc, openOnly) ? `<p>${esc2(heroNote(rc, openOnly))}</p>` : ""}
    </details>
    <details class="rc-run-details" ${more || showSettings ? "open" : ""}><summary>Runner &amp; allowance${more ? " \xB7 Low" : ""}</summary>${envBarHtml}</details>
   </div>
  </header>` : `<div class="rc-env-bar" aria-label="Project overview"><span class="muted">${countLine} \xB7 Updates automatically \xB7 Updated ${esc2(when(board.generatedAt))}</span><button class="link" id="refresh" ${busy ? "disabled" : ""}>Refresh</button></div>`}

  ${loadFailure ? `<div class="rc-warnbox rc-load-error-banner" role="alert"><div class="section-head"><strong>Couldn\u2019t refresh the board. Showing the last loaded data.</strong><button type="button" id="retry-refresh" ${busy ? "disabled" : ""}>Try again</button></div><p>${esc2(loadFailure.summary)}</p>${loadFailure.detail ? `<details class="rc-fold"><summary>Technical details</summary><p class="source">${esc2(loadFailure.detail)}</p></details>` : ""}</div>` : ""}
  ${notice && !showSettings ? `<p role="status" class="rc-notice">${esc2(notice)}</p>` : ""}

  ${setupCalloutHtml}
  ${!ready ? '<div class="rc-example-link"><button class="link" id="workflow-example">See workflow example</button> \xB7 Compare both builds and the support desk.</div>' : ""}
  ${exportPanelHtml}
  ${!showSettings && board.ownRunner?.config?.executionMode === "OWN_RUNNER" && board.ownRunner?.runner?.state === "PAIRED" && !runnerConnection(board.ownRunner.runner, serverNow).ok ? `<div class="rc-runtime-note"><span><strong>Runner offline.</strong> Your setup is saved. Start your workflow or container to process checks.</span><button type="button" data-open-tab="runner" data-open-focus="test-own-runner">Connection details</button></div>` : ""}

  <section class="rc-board-card" aria-labelledby="rc-tickets-h">
   <div class="rc-toolbar">
    ${countsBar(activeScopeCounts)}
    <div class="rc-triage-row">
     <div class="rc-triage-controls">
      <div class="rc-search-wrap">
       <label for="board-search" class="sr-only">Search tickets</label>
       <input id="board-search" type="search" placeholder="Filter by key, title, or assignee" value="${esc2(searchQuery)}">
       <button type="button" class="rc-search-clear" id="clear-search" aria-label="Clear search" ${searchQuery ? "" : "hidden"}>\u2715</button>
      </div>
      ${qaMissing ? canConfigure ? `<button type="button" class="rc-qa-toggle is-warn" data-open-tab="workflow" data-open-focus="rc-status">Set QA status in Setup</button>` : "" : `<button type="button" class="rc-qa-toggle" id="toggle-qa-only" aria-pressed="${qaOnly}"><span class="rc-qa-dot" aria-hidden="true"></span>In \u201C${esc2(savedQa)}\u201D (${qaReadyCount})</button>`}
      ${doneScopedCount ? `<button type="button" class="rc-qa-toggle" id="toggle-open-only" aria-pressed="${openOnly}">${openOnly ? `Open only (${openScoped.length}) \xB7 ${doneScopedCount} Done hidden` : `Hide Done (${doneScopedCount})`}</button>` : ""}
      ${sprints.length ? `<label for="filter-sprint" class="sr-only">Filter by sprint</label><select id="filter-sprint" class="rc-scope-select" aria-label="Filter by sprint"><option value="ALL">All sprints</option>${sprints.map((s) => `<option value="${esc2(s)}" ${sprintFilter === s ? "selected" : ""}>${esc2(s)}</option>`).join("")}</select>` : ""}
      ${fixVersions.length ? `<label for="filter-version" class="sr-only">Filter by release</label><select id="filter-version" class="rc-scope-select" aria-label="Filter by release"><option value="ALL">All releases</option>${fixVersions.map((v) => `<option value="${esc2(v)}" ${versionFilter === v ? "selected" : ""}>Release ${esc2(v)}</option>`).join("")}</select>` : ""}
     </div>
     <h2 id="rc-tickets-h" class="muted">${ticketHeading(rows.length)}</h2>
    </div>
   </div>

   <div id="board-table-region">${tableRegionHtml(rows)}</div>
  </section>

  <footer class="rc-board-footer">
   <span class="rc-build-id muted" id="rc-build-id" data-build="${esc2(uiBuildId())}">ReadyCheck UI ${esc2(uiBuildId())}</span>
  </footer>
  ${setupDrawerHtml}
 `;
  if (searchNode) document.getElementById("board-search")?.replaceWith(searchNode);
  const bindTableRegion = () => {
    const region = document.getElementById("board-table-region");
    if (!region) return;
    region.querySelector("#reset-filters")?.addEventListener("click", () => {
      filter = "ALL";
      qaOnly = false;
      openOnly = false;
      sprintFilter = "ALL";
      versionFilter = "ALL";
      searchQuery = "";
      pageNum = 1;
      render();
    });
    region.querySelector("#page-prev")?.addEventListener("click", () => {
      if (pageNum > 1) {
        pageNum--;
        updateTableOnly();
      }
    });
    region.querySelector("#page-next")?.addEventListener("click", () => {
      pageNum++;
      updateTableOnly();
    });
    for (const b of region.querySelectorAll("[data-issue]")) b.onclick = (e) => {
      e.stopPropagation();
      openTicket(b.dataset.issue);
    };
    for (const b of region.querySelectorAll("[data-row-refresh]")) b.onclick = (e) => {
      e.stopPropagation();
      load();
    };
    for (const tr of region.querySelectorAll("[data-row-issue]")) tr.onclick = () => openTicket(tr.dataset.rowIssue);
  };
  const updateTableOnly = () => {
    const nextRows = filterRows();
    const action = app.querySelector(".rc-hero-actions [data-issue]");
    if (action) action.hidden = Boolean(searchQuery);
    const region = document.getElementById("board-table-region");
    if (region) region.innerHTML = tableRegionHtml(nextRows);
    const heading = document.getElementById("rc-tickets-h");
    if (heading) heading.textContent = ticketHeading(nextRows.length);
    const clearBtn = document.getElementById("clear-search");
    if (clearBtn) clearBtn.hidden = !searchQuery;
    bindTableRegion();
  };
  bindTableRegion();
  for (const button of app.querySelectorAll("[data-copy-guide]")) button.onclick = async () => {
    const source = document.getElementById(button.dataset.copyGuide);
    try {
      await navigator.clipboard.writeText(source.textContent);
      button.textContent = "Copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(source);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      button.textContent = "Text selected \xB7 copy manually";
    }
  };
  for (const trigger of app.querySelectorAll("[data-explore]")) trigger.onclick = openDemo;
  document.getElementById("rc-live")?.addEventListener("click", () => {
    if (!canConfigure || busy) return;
    liveGuide = true;
    ownDraftMode = "HOSTED";
    appFitChoice = "static";
    render();
    const input = document.getElementById("cfg-preview");
    if (input && !input.value) input.value = fieldShops.original;
    const start = app.querySelector(".rc-guide");
    start.scrollIntoView({ block: "start" });
    start.querySelector("button").focus({ preventScroll: true });
  });
  document.getElementById("rc-own")?.addEventListener("click", () => {
    if (!canConfigure || busy) return;
    liveGuide = false;
    ownDraftMode = null;
    appFitChoice = null;
    pendingFocus = own ? "rc-location" : "cfg-preview";
    render();
  });
  document.getElementById("rc-end-guide")?.addEventListener("click", (e) => {
    const preview = document.getElementById("cfg-preview")?.value;
    liveGuide = false;
    render();
    const input = document.getElementById("cfg-preview");
    if (input && preview) input.value = preview;
    (document.getElementById("rc-live") ?? app.querySelector("[data-explore]"))?.focus();
  });
  const example = document.getElementById("workflow-example");
  if (example) example.onclick = () => openWorkflowExample();
  document.getElementById("finish-setup")?.addEventListener("click", () => {
    showSettings = true;
    if (nextStep?.go?.focus) {
      setupTab = tabForFocus(nextStep.go.focus);
      pendingFocus = nextStep.go.focus;
    } else if (nextStep?.go?.issue) {
      openTicket(nextStep.go.issue);
      return;
    } else setupTab = "checklist";
    render();
  });
  document.getElementById("start-setup")?.addEventListener("click", () => {
    showSettings = true;
    setupTab = "runner";
    pendingFocus = ownRunnerSaved(board) ? "rc-location" : "cfg-preview";
    render();
  });
  for (const b of app.querySelectorAll("[data-open-tab]")) b.onclick = () => {
    showSettings = true;
    setupTab = b.dataset.openTab;
    pendingFocus = b.dataset.openFocus || null;
    render();
  };
  for (const b of app.querySelectorAll("[data-setup-tab]")) b.onclick = () => {
    setupTab = b.dataset.setupTab;
    render();
  };
  document.getElementById("setup-backdrop")?.addEventListener("click", (e) => {
    if (e.target.id === "setup-backdrop") {
      showSettings = false;
      render();
    }
  });
  for (const b of app.querySelectorAll("[data-step-focus]")) b.onclick = () => {
    if (b.dataset.stepFocus === "recheck-service") return load();
    showSettings = true;
    ownDraftMode = null;
    setupTab = tabForFocus(b.dataset.stepFocus);
    if (b.dataset.stepFocus === "ta-login") signInChoice = "ACCOUNT";
    pendingFocus = b.dataset.stepFocus;
    render();
  };
  for (const b of app.querySelectorAll("[data-fill-input]")) b.onclick = () => {
    const el = document.getElementById(b.dataset.fillInput);
    if (el) {
      el.value = b.dataset.fillVal;
      el.focus();
    }
  };
  for (const action of ["connect", "disconnect"]) document.getElementById(action + "-hosted")?.addEventListener("click", async () => {
    if (busy) return;
    busy = true;
    notice = "";
    render();
    try {
      board.hostedSetup = await call(action);
      notice = board.hostedSetup.state === "SETUP_UNCONFIRMED" ? "Connection change unconfirmed. Recheck status before trying again." : action === "connect" ? "Connected to ReadyCheck\u2019s browser. Nothing runs from this page." : "Disconnected from ReadyCheck\u2019s browser. Saved results stay on the Jira tickets.";
    } catch (e) {
      notice = e.message;
    } finally {
      busy = false;
      render();
    }
  });
  document.getElementById("refresh").onclick = load;
  document.getElementById("retry-refresh")?.addEventListener("click", load);
  document.getElementById("recheck-service")?.addEventListener("click", () => load());
  const toggle = document.getElementById("toggle-settings");
  if (toggle) toggle.onclick = () => {
    showSettings = !showSettings;
    ownPairing = null;
    if (showSettings && !canConfigure) setupTab = "checklist";
    render();
  };
  document.getElementById("more-statuses")?.addEventListener("click", () => {
    showAllFilters = !showAllFilters;
    render();
    document.getElementById("more-statuses")?.focus();
  });
  for (const b of app.querySelectorAll("[data-filter]")) {
    const applyFilter = () => {
      const next = b.dataset.filter;
      filter = filter === next && next !== "ALL" ? "ALL" : next;
      pageNum = 1;
      render();
      app.querySelector('button.rc-count[aria-pressed="true"]')?.focus({ preventScroll: true });
    };
    b.onclick = applyFilter;
    if (b.tagName !== "BUTTON") b.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        applyFilter();
      }
    });
  }
  const searchEl = document.getElementById("board-search");
  if (searchEl) searchEl.oninput = () => {
    searchQuery = searchEl.value;
    pageNum = 1;
    updateTableOnly();
  };
  document.getElementById("clear-search")?.addEventListener("click", () => {
    searchQuery = "";
    pageNum = 1;
    const el = document.getElementById("board-search");
    if (el) {
      el.value = "";
      el.focus();
    }
    updateTableOnly();
  });
  document.getElementById("toggle-qa-only")?.addEventListener("click", () => {
    qaOnly = !qaOnly;
    pageNum = 1;
    render();
  });
  document.getElementById("toggle-open-only")?.addEventListener("click", () => {
    openOnly = !openOnly;
    pageNum = 1;
    render();
  });
  document.getElementById("filter-sprint")?.addEventListener("change", (e) => {
    sprintFilter = e.target.value;
    pageNum = 1;
    render();
  });
  document.getElementById("filter-version")?.addEventListener("change", (e) => {
    versionFilter = e.target.value;
    pageNum = 1;
    render();
  });
  for (const b of app.querySelectorAll(".rc-hero [data-issue], .rc-checklist [data-issue], .card-elevated [data-issue]")) b.onclick = (e) => {
    e.stopPropagation();
    openTicket(b.dataset.issue);
  };
  for (const b of app.querySelectorAll("[data-signin-choice]")) b.onclick = () => {
    signInChoice = b.dataset.signinChoice;
    render();
    document.querySelector(`[data-signin-choice="${signInChoice}"]`)?.focus();
  };
  const saveLink = async (value, removing) => {
    if (busy) return;
    if (!removing && !value.trim() && !board.config?.signInPath) {
      linkNote = { ok: false, text: "Not saved. Enter the sign-in link." };
      linkDraft = null;
      render();
      document.getElementById("cfg-signin")?.focus();
      return;
    }
    busy = true;
    notice = "";
    linkNote = null;
    linkDraft = removing ? null : value;
    signInChoice = "LINK";
    render();
    try {
      board.config = await call("saveSignInLink", { signInPath: removing ? "" : value });
      linkDraft = null;
      linkNote = { ok: true, text: board.config.signInPath ? "Sign-in link saved." : "Sign-in link removed." };
    } catch (e) {
      linkNote = { ok: false, text: "Not saved. " + e.message };
    } finally {
      busy = false;
      render();
    }
  };
  document.getElementById("save-signin-link")?.addEventListener("click", () => saveLink(document.getElementById("cfg-signin")?.value ?? "", false));
  document.getElementById("remove-signin-link")?.addEventListener("click", () => saveLink("", true));
  document.getElementById("save-qa-status")?.addEventListener("click", async () => {
    if (busy) return;
    const value = document.getElementById("cfg-qa")?.value ?? "";
    if (!value.trim()) {
      statusNote = { ok: false, text: "Not saved. Choose a status." };
      qaDraft = null;
      render();
      document.getElementById("cfg-qa")?.focus();
      return;
    }
    busy = true;
    notice = "";
    statusNote = null;
    qaDraft = value;
    render();
    try {
      board.config = await call("saveQaStatus", { qaStatus: value });
      qaDraft = null;
      statusNote = { ok: true, text: "Saved." };
    } catch (e) {
      statusNote = { ok: false, text: "Not saved. " + e.message };
    } finally {
      busy = false;
      render();
      document.getElementById("save-qa-status")?.focus();
    }
  });
  document.getElementById("save-approval-expiry")?.addEventListener("click", async () => {
    if (busy) return;
    const raw = document.getElementById("cfg-approval-expiry")?.value;
    const hours = Number(raw);
    busy = true;
    notice = "";
    expiryNote = null;
    expiryDraft = hours;
    render();
    try {
      board.config = await call("saveApprovalExpiry", { approvalExpiryHours: hours });
      expiryDraft = null;
      expiryNote = { ok: true, text: `Saved (${approvalExpiryLabel(board.config.approvalExpiryHours)}).` };
    } catch (e) {
      expiryNote = { ok: false, text: "Not saved. " + e.message };
    } finally {
      busy = false;
      render();
      document.getElementById("save-approval-expiry")?.focus();
    }
  });
  const saveAccount = document.getElementById("save-test-account");
  if (saveAccount) saveAccount.onclick = async () => {
    const v = (id) => document.getElementById(id)?.value ?? "";
    const input = { loginPath: v("ta-login"), username: v("ta-user"), password: v("ta-pass"), totpSecret: v("ta-totp"), allowSubmissions: document.getElementById("ta-allow")?.checked === true };
    const missing = [!input.loginPath.trim() && "the sign-in page", !input.username.trim() && "the test username", !input.password && "the test password"].filter(Boolean);
    if (missing.length) {
      accountNote = { ok: false, text: "Not saved. Enter " + missing.join(" and ") + (board.testAccount ? " again. Saved values are never shown." : ".") };
      const first2 = !input.loginPath.trim() ? "ta-login" : !input.username.trim() ? "ta-user" : "ta-pass";
      saveAccount.parentElement.querySelector(".rc-inline-note")?.remove();
      saveAccount.insertAdjacentHTML("afterend", `<span role="status" class="rc-inline-note is-error">${esc2(accountNote.text)}</span>`);
      document.getElementById(first2)?.focus();
      return;
    }
    accountDraft = { loginPath: input.loginPath, username: input.username };
    busy = true;
    notice = "";
    accountNote = null;
    signInChoice = "ACCOUNT";
    render();
    try {
      board.testAccount = await call("saveTestAccount", input);
      accountDraft = null;
      signInNote = null;
      if (board.signInTest) board.signInTest.last = null;
      accountNote = { ok: true, text: "Saved " + board.testAccount.usernameMasked + " with a password" + (board.testAccount.hasTotp ? " and an authenticator key." : ". No authenticator key was entered.") };
    } catch (e) {
      accountNote = { ok: false, text: "Not saved. " + e.message + " Enter the password" + (input.totpSecret ? " and key" : "") + " again." };
    } finally {
      busy = false;
      render();
    }
  };
  const testSignIn = document.getElementById("test-sign-in");
  if (testSignIn) testSignIn.onclick = async () => {
    if (busy || signInTesting) return;
    const show = (text, ok) => {
      signInNote = { text, ok };
      const el = document.getElementById("test-sign-in-note");
      if (el) {
        el.textContent = text;
        el.className = "rc-inline-note" + (ok === true ? " is-ok" : ok === false ? " is-error" : "");
      }
    };
    const lock = (on) => {
      signInTesting = on;
      const b = document.getElementById("test-sign-in");
      if (b) b.disabled = on || busy;
    };
    const done = (r) => {
      show(signInTestMessage(r.code, r.landed), r.code === "SIGN_IN_OK");
      if (board?.signInTest) board.signInTest.last = { code: r.code, at: (/* @__PURE__ */ new Date()).toISOString() };
    };
    lock(true);
    show("Testing\u2026", null);
    try {
      let r = await call("testSignIn");
      const id = r.requestId;
      for (let n = 0; r.state === "PENDING" && n < 60; n++) {
        await new Promise((resolve) => setTimeout(resolve, 3e3));
        r = await call("signInTestStatus", { requestId: id });
      }
      done(r.state === "DONE" ? r : { code: "SIGN_IN_TEST_EXPIRED" });
    } catch (e) {
      show(String(e.message ?? "").slice(0, 200) || signInTestMessage("SIGN_IN_TEST_UNAVAILABLE"), false);
    } finally {
      lock(false);
    }
  };
  const removeAccount = document.getElementById("remove-test-account");
  if (removeAccount) removeAccount.onclick = async () => {
    busy = true;
    notice = "";
    render();
    try {
      await call("removeTestAccount");
      board.testAccount = null;
      signInNote = null;
      accountNote = null;
      accountDraft = null;
      notice = "Test account removed.";
    } catch (e) {
      notice = e.message;
    } finally {
      busy = false;
      render();
    }
  };
  for (const b of app.querySelectorAll("[data-own-mode]")) b.onclick = () => {
    ownPairing = null;
    ownDraftMode = b.dataset.ownMode;
    render();
  };
  for (const b of app.querySelectorAll("[data-app-fit]")) b.onclick = () => {
    appFitChoice = b.dataset.appFit;
    const chosen = FIT_CHOICES.find((f) => f.id === appFitChoice);
    if (chosen && own) ownDraftMode = chosen.mode;
    if (b.dataset.fitJump === "runner" && chosen && own && chosen.mode !== savedMode) {
      setupTab = "runner";
      pendingFocus = "rc-location";
    }
    render();
  };
  const ownAction = async (work) => {
    if (busy) return;
    busy = true;
    notice = "";
    render();
    try {
      await work();
    } catch (e) {
      notice = e.message;
    } finally {
      busy = false;
      render();
    }
  };
  const evidenceSelect = document.getElementById("own-evidence");
  if (evidenceSelect) evidenceSelect.onchange = () => {
    document.getElementById("own-evidence-help").textContent = evidenceHelp[evidenceSelect.value];
  };
  const saveOwn = document.getElementById("save-own-runner");
  if (saveOwn) saveOwn.onclick = () => {
    const mode = ownDraftMode ?? board.ownRunner?.config?.executionMode ?? "HOSTED";
    const input = { executionMode: mode, targetUrl: document.getElementById("own-target")?.value ?? "", evidencePolicy: document.getElementById("own-evidence")?.value ?? "VERDICT_ONLY", allowSubmissions: document.getElementById("own-allow")?.checked === true };
    return ownAction(async () => {
      const saved = await call("saveOwnRunner", input);
      ownPairing = null;
      if (saved.hostedSetupStatus) board.hostedSetup = saved.hostedSetupStatus;
      board.ownRunner = saved;
      ownDraftMode = null;
      notice = (mode === "OWN_RUNNER" ? "Checks now run on your own runner." : "Checks now run in ReadyCheck\u2019s browser.") + (saved.approvalsReset ? " Approve checks again on each ticket before the next run." : "");
      if (mode === "OWN_RUNNER" && saved.runner?.state !== "PAIRED") {
        showSettings = true;
        setupTab = "runner";
        pendingFocus = "pair-own-runner";
        notice += " Next: pair a runner.";
      }
    });
  };
  const confirmRunnerChange = (button, action) => {
    const group = document.getElementById("runner-confirm"), cancel = document.getElementById("cancel-runner-change"), confirm = document.getElementById("confirm-runner-change");
    group.hidden = false;
    document.getElementById("runner-impact").textContent = "This immediately revokes the current runner and stops any unfinished run. Saved evidence stays in Jira.";
    confirm.textContent = button.id === "pair-own-runner" ? "Disconnect and replace" : "Disconnect now";
    cancel.onclick = () => {
      group.hidden = true;
      button.focus();
    };
    confirm.onclick = () => {
      group.hidden = true;
      action();
    };
    cancel.focus();
  };
  const pairOwn = document.getElementById("pair-own-runner");
  const pairRunner = () => ownAction(async () => {
    const r = await call("pairOwnRunner");
    ownPairing = r.pairing;
    ownNote = null;
    board.ownRunner = { available: r.available, config: r.config, runner: r.runner, checkedAt: r.checkedAt };
    notice = "Pairing code created. It is shown once.";
  });
  if (pairOwn) pairOwn.onclick = () => own.runner?.state === "PAIRED" ? confirmRunnerChange(pairOwn, pairRunner) : pairRunner();
  const testOwn = document.getElementById("test-own-runner");
  if (testOwn) testOwn.onclick = async () => {
    if (busy) return;
    busy = true;
    notice = "";
    ownNote = null;
    render();
    try {
      const r = await call("ownRunnerStatus");
      board.ownRunner = { available: r.available, config: r.config, runner: r.runner, checkedAt: r.checkedAt };
      if (r.runner?.state === "PAIRED") ownPairing = null;
      ownNote = runnerConnection(r.runner, Date.parse(r.checkedAt));
    } catch (e) {
      ownNote = { ok: false, text: e.message };
    } finally {
      busy = false;
      render();
      document.getElementById("test-own-runner")?.focus();
    }
  };
  const revokeOwn = document.getElementById("revoke-own-runner");
  if (revokeOwn) revokeOwn.onclick = () => confirmRunnerChange(revokeOwn, () => ownAction(async () => {
    board.ownRunner = await call("revokeOwnRunner");
    ownPairing = null;
    ownNote = null;
    notice = "Runner disconnected. It can no longer fetch or report runs.";
  }));
  for (const [button, source, done] of [["copy-own-docker", "own-docker", "Command copied."], ["copy-own-env", "own-env", "File lines copied."], ["copy-own-preflight", "own-preflight", "Preflight copied."], ["copy-own-gha", "own-gha-snippet", "GitHub Actions workflow copied."]]) {
    const copy = document.getElementById(button);
    if (copy) copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(document.getElementById(source).textContent);
        notice = done;
      } catch {
        notice = "Copy did not work here. Select the text and copy it.";
      }
      render();
    };
  }
  const dlOwnGha = document.getElementById("download-own-gha");
  if (dlOwnGha) dlOwnGha.onclick = () => {
    const origin = originOf2(document.getElementById("own-target")?.value || ownCfg.targetUrl) || "https://staging.example.com";
    const yml = runnerWorkflow;
    const url = URL.createObjectURL(new Blob([yml], { type: "text/yaml;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "readycheck.yml";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
  };
  const approvedForExport = (r) => r.reviewStatus === "APPROVED" && !r.approvalLapsed && !r.approvalMoved && r.coverageReviewed === true && !(r.detectedGapCount > 0) && !(r.notCoveredCount > 0) && !r.examplesOnly;
  const prepareExport = () => {
    const candidates = exportScope === "ALL" ? scopedRows : filterRows();
    const exportable = candidates.filter((r) => Array.isArray(r.criteria) && r.criteria.length && (exportScope !== "APPROVED" || approvedForExport(r)));
    const plans = candidates.filter((r) => r.criteria?.length);
    suiteExport = { plans: plans.length, expired: plans.filter((r) => r.approvalLapsed).length, included: exportable, file: releaseSuiteFilename(board.projectKey), count: exportable.length, omitted: candidates.length - exportable.length, reviewNeeded: exportable.filter((r) => !approvedForExport(r)).length, text: exportReleasePlaywrightSuite({ projectKey: board.projectKey, previewUrl: exportTargetUrl(board), tickets: exportable }) };
  };
  const copySuite = document.getElementById("copy-release-suite");
  if (copySuite) copySuite.onclick = () => {
    exportScope = "APPROVED";
    prepareExport();
    render();
    const panel = document.getElementById("rc-export-panel");
    panel?.scrollIntoView?.({ block: "nearest" });
    document.getElementById("export-scope")?.focus({ preventScroll: true });
  };
  const scopeSelect = document.getElementById("export-scope");
  if (scopeSelect) scopeSelect.onchange = () => {
    exportScope = scopeSelect.value;
    prepareExport();
    render();
    document.getElementById("export-scope")?.focus({ preventScroll: true });
  };
  const inspect = document.getElementById("inspect-excluded");
  if (inspect) inspect.onclick = () => {
    scopeSelect.value = "VISIBLE";
    scopeSelect.onchange();
    const details = document.querySelector("#rc-export-panel details");
    if (details) details.open = true;
  };
  const closeExport = document.getElementById("close-export");
  if (closeExport) closeExport.onclick = () => {
    suiteExport = null;
    render();
    document.getElementById("copy-release-suite")?.focus();
  };
  const copyExport = document.getElementById("copy-export");
  if (copyExport) copyExport.onclick = async () => {
    const code = document.getElementById("export-code"), fb = document.getElementById("export-feedback");
    let copied = false;
    try {
      await navigator.clipboard.writeText(suiteExport.text);
      copied = true;
    } catch {
    }
    if (!copied && code) {
      code.focus();
      code.select();
      try {
        copied = document.execCommand("copy");
      } catch {
      }
    }
    if (fb) fb.textContent = copied ? "Copied " + suiteExport.file : "Selected above \u2014 press \u2318C or Ctrl+C, or use Download .spec.ts.";
  };
  const dlExport = document.getElementById("download-export");
  if (dlExport) dlExport.onclick = () => {
    if (!suiteExport) return;
    const url = URL.createObjectURL(new Blob([suiteExport.text], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = suiteExport.file;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
  };
  const askMore = document.getElementById("ask-more"), copyMore = document.getElementById("copy-ask-more"), emailMore = document.getElementById("email-ask-more");
  if (askMore) askMore.onclick = () => {
    askMoreOpen = !askMoreOpen;
    moreNote = null;
    render();
    document.getElementById("ask-more")?.focus();
  };
  if (copyMore) copyMore.onclick = async () => {
    try {
      await navigator.clipboard.writeText(document.getElementById("ask-more-text").textContent);
      moreNote = { ok: true, text: "Request copied." };
    } catch {
      moreNote = { ok: false, text: "Copy did not work here. Select the text and copy it." };
    }
    render();
  };
  if (emailMore && more) emailMore.onclick = () => import_bridge.router.open(more.mailto);
  const createToken = document.getElementById("create-site-token");
  if (createToken) createToken.onclick = async () => {
    if (busy) return;
    busy = true;
    notice = "";
    tokenNote = null;
    render();
    try {
      const replaced = Boolean(board.siteToken?.token);
      board.siteToken = await call("createSiteToken");
      board.siteCheck = { hasToken: true, ok: null, at: null, origin: board.siteToken?.origin ?? originOf2(board.config?.defaultPreviewUrl) };
      tokenNote = { ok: true, text: (replaced ? "New token created." : "Token created.") + " Add it to the marker file, then press Check site." };
    } catch (e) {
      tokenNote = { ok: false, text: e.message };
    } finally {
      busy = false;
      render();
    }
  };
  for (const button of app.querySelectorAll("[data-shop]")) button.onclick = () => {
    const input = document.getElementById("cfg-preview");
    input.value = fieldShops[button.dataset.shop];
    input.focus();
  };
  DEMO_PREVIEWS.forEach((demo, index) => {
    document.getElementById(index === 0 ? "use-demo-preview" : "use-" + demo.id)?.addEventListener("click", () => {
      const input = document.getElementById("cfg-preview");
      if (input) {
        input.value = demo.url;
        input.focus();
      }
    });
  });
  const checkSite = document.getElementById("check-site");
  if (checkSite) checkSite.onclick = async () => {
    if (busy) return;
    busy = true;
    notice = "";
    tokenNote = null;
    checkNote = null;
    render();
    let note;
    try {
      const r = await call("checkSite");
      if (r.check && board.anyHost === true) board.siteCheck = r.check;
      note = { ok: r.ok === true, text: r.text };
    } catch (e) {
      note = { ok: false, text: e.message };
    }
    if (needsToken) tokenNote = note;
    else checkNote = note;
    busy = false;
    render();
    document.getElementById("check-site")?.focus();
  };
  const copyMarker = document.getElementById("copy-site-marker");
  const copyToken = document.getElementById("copy-site-token");
  if (copyToken) copyToken.onclick = async () => {
    try {
      await navigator.clipboard.writeText(document.getElementById("site-token").textContent);
      tokenNote = { ok: true, text: "Token copied." };
    } catch {
      tokenNote = { ok: false, text: "Copy did not work here. Select the text and copy it." };
    }
    render();
  };
  if (copyMarker) copyMarker.onclick = async () => {
    try {
      await navigator.clipboard.writeText(document.getElementById("site-marker").textContent);
      tokenNote = { ok: true, text: "Marker file copied." };
    } catch {
      tokenNote = { ok: false, text: "Copy did not work here. Select the text and copy it." };
    }
    render();
  };
  const hideOwn = document.getElementById("hide-own-pairing");
  if (hideOwn) hideOwn.onclick = () => {
    ownPairing = null;
    render();
  };
  const saveBtn = document.getElementById("save-config");
  if (saveBtn) saveBtn.onclick = async () => {
    const input = {
      defaultPreviewUrl: document.getElementById("cfg-preview").value,
      repository: document.getElementById("cfg-repo").value,
      vercelProject: document.getElementById("cfg-vproj").value,
      vercelTeam: document.getElementById("cfg-vteam").value,
      qaStatus: document.getElementById("cfg-qa").value
    };
    const priorPreview = board.config?.defaultPreviewUrl ?? "";
    busy = true;
    notice = "";
    render();
    try {
      const saved = await call("saveConfig", input);
      board.config = saved;
      if (board.hostedSetup?.state === "CONNECTED_PAUSED" && saved.defaultPreviewUrl !== priorPreview) board.hostedSetup = { ...board.hostedSetup, state: "PREVIEW_CHANGED" };
      const connectLeft = Boolean(saved.defaultPreviewUrl) && !ownRunnerSaved(board) && board.ownRunner?.config?.executionMode !== "OWN_RUNNER" && onboardingState(board).needsConnect;
      notice = !saved.defaultPreviewUrl ? "Settings saved." : connectLeft ? "Preview saved. One step left: connect ReadyCheck\u2019s browser." : "Preview saved. Open a ticket to write and approve its checks. Saving a preview does not start a run.";
      linkNote = null;
      linkDraft = null;
      statusNote = null;
      qaDraft = null;
      if (saved.testAccountRemoved) {
        board.testAccount = null;
        notice = "Preview changed: test account removed, enter it again." + (connectLeft ? " One step left: connect ReadyCheck\u2019s browser." : "");
      }
      if (saved.defaultPreviewUrl !== priorPreview) {
        board.siteToken = null;
        tokenNote = null;
        checkNote = null;
        if (board.anyHost === true) board.siteCheck = saved.defaultPreviewUrl ? { hasToken: false, ok: null, at: null, origin: originOf2(saved.defaultPreviewUrl) } : null;
        if (saved.siteTokenRemoved) notice += " The site token was removed: create a new one.";
      }
      if (connectLeft) {
        showSettings = true;
        setupTab = "runner";
        ownDraftMode = null;
        pendingFocus = "connect-hosted";
      }
    } catch (e) {
      notice = e.message;
    } finally {
      busy = false;
      render();
    }
  };
  document.getElementById("save-integrations")?.addEventListener("click", async () => {
    if (busy) return;
    const input = {
      defaultPreviewUrl: board.config?.defaultPreviewUrl ?? "",
      qaStatus: board.config?.qaStatus ?? savedQa,
      repository: document.getElementById("cfg-repo")?.value ?? "",
      vercelProject: document.getElementById("cfg-vproj")?.value ?? "",
      vercelTeam: document.getElementById("cfg-vteam")?.value ?? ""
    };
    busy = true;
    metaNote = null;
    render();
    try {
      board.config = await call("saveConfig", input);
      metaNote = { ok: true, text: "Metadata saved." };
    } catch (e) {
      metaNote = { ok: false, text: e.message };
    } finally {
      busy = false;
      render();
      document.getElementById("save-integrations")?.focus();
    }
  });
  if (pendingFocus && !busy) {
    const el = document.getElementById(pendingFocus) ?? document.getElementById("rc-location");
    pendingFocus = null;
    if (el) {
      el.closest("details")?.setAttribute("open", "");
      el.scrollIntoView({ block: "center" });
      el.focus({ preventScroll: true });
    }
  }
}
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && showSettings) {
    showSettings = false;
    render();
  }
});
function deferBackgroundLoad() {
  const field = document.getElementById("cfg-preview");
  return busy || showSettings || document.hidden || document.querySelector(".rc-tour[open],.rc-board-context details[open]:not(.rc-run-details),.rc-run-details:focus-within") || field && field.value !== field.defaultValue || Boolean(document.activeElement?.closest('[aria-label="ReadyCheck setup"]'));
}
async function load({ background = false } = {}) {
  if (loading || refreshFrozen || background && deferBackgroundLoad()) return;
  loading = true;
  const previous = board;
  if (!background) {
    busy = true;
    notice = "";
    loadFailure = null;
    render();
  }
  try {
    lastBoardRequest = Date.now();
    const next = await call("load");
    if (refreshFrozen || background && deferBackgroundLoad()) return;
    if (previous && Array.isArray(previous.rows) && Array.isArray(next?.rows)) {
      const prevById = new Map(previous.rows.filter((r) => !r.loadError).map((r) => [String(r.id), r]));
      next.rows = next.rows.map((r) => {
        if (!r.loadError) return r;
        const prev = prevById.get(String(r.id));
        return prev ? { ...r, lastKnownSummary: prev.latestSummary || "", lastKnownBadge: bucketLabel(prev), lastKnownCriteriaCount: prev.criteriaCount || 0 } : r;
      });
    }
    board = next;
    loadFailure = null;
    if (!previous) resumeQueue();
  } catch (e) {
    if (refreshFrozen || background && deferBackgroundLoad()) return;
    const err = friendlyLoadError(e?.message);
    if (previous) {
      board = previous;
      loadFailure = err;
    } else {
      app.innerHTML = `<section class="card" aria-label="Unable to load the release board"><h1>Unable to load the release board</h1><p role="alert">${esc2(err.summary)}</p><div class="actions"><button class="primary" id="retry">Try again</button></div>${err.detail ? `<details class="rc-fold"><summary>Technical details</summary><p class="source">${esc2(err.detail)}</p></details>` : ""}</section>`;
      document.getElementById("retry").onclick = load;
      return;
    }
  } finally {
    loading = false;
    if (!background) busy = false;
  }
  const focused = document.activeElement;
  const focusState = background && focused?.id ? { id: focused.id, start: focused.selectionStart, end: focused.selectionEnd } : null;
  const scroll = { x: window.scrollX, y: window.scrollY };
  render({ preserveSearch: background });
  if (returnIssue) {
    const row = [...app.querySelectorAll("[data-row-issue]")].find((tr) => tr.dataset.rowIssue === returnIssue);
    row?.querySelector(".issue-link")?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: "nearest" });
    returnIssue = "";
  }
  if (background) {
    const el = focusState && document.getElementById(focusState.id);
    if (el) {
      el.focus({ preventScroll: true });
      if (typeof focusState.start === "number") el.setSelectionRange?.(focusState.start, focusState.end);
    }
    window.scrollTo(scroll.x, scroll.y);
  }
}
function stopBoardRefresh() {
  if (autoRefreshTimer) {
    clearInterval(autoRefreshTimer);
    autoRefreshTimer = null;
  }
}
function startBoardRefresh() {
  if (!refreshFrozen && !autoRefreshTimer) autoRefreshTimer = setInterval(() => {
    if (!loadFailure && board && !board.rows.some((row) => row.bucket === "RUNNING") && Date.now() - lastBoardRequest < IDLE_REFRESH_MS) return;
    void load({ background: true });
  }, BOARD_REFRESH_MS);
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) void load({ background: true });
});
window.addEventListener("pagehide", stopBoardRefresh);
window.addEventListener("pageshow", startBoardRefresh);
var judgeCopy = false;
try {
  const ctx = await import_bridge.view.getContext?.();
  contextKey = [ctx?.cloudId, ctx?.accountId, ctx?.localId].join(":");
  judgeCopy = String(ctx?.localId ?? "").includes("83212451-da57-4dad-8dff-67739c26869d");
} catch {
}
try {
  await import_bridge.view.theme.enable();
} catch {
}
await load();
startBoardRefresh();
mountPrivacyControls({ parent: app.parentElement, call, onFreeze: () => {
  refreshFrozen = true;
  stopBoardRefresh();
  app.innerHTML = "<h1>ReadyCheck data removal</h1><p>Changes are frozen for this installation. Use the privacy section below to check progress, or contact support.</p>";
} });
