(function () {
  'use strict';
  const modules = Object.create(null);
  function require(id) { return modules[id]; }
  modules["./vendor/pako"] = (function (module) {
var exports = module.exports;
// (C) 1995-2013 Jean-loup Gailly and Mark Adler
// (C) 2014-2017 Vitaly Puzrin and Andrey Tupitsin
//
// This software is provided 'as-is', without any express or implied
// warranty. In no event will the authors be held liable for any damages
// arising from the use of this software.
//
// Permission is granted to anyone to use this software for any purpose,
// including commercial applications, and to alter it and redistribute it
// freely, subject to the following restrictions:
//
// 1. The origin of this software must not be misrepresented; you must not
//   claim that you wrote the original software. If you use this software
//   in a product, an acknowledgment in the product documentation would be
//   appreciated but is not required.
// 2. Altered source versions must be plainly marked as such, and must not be
//   misrepresented as being the original software.
// 3. This notice may not be removed or altered from any source distribution.
/*! pako 1.0.11, https://github.com/nodeca/pako
(The MIT License)

Copyright (C) 2014-2017 by Vitaly Puzrin and Andrei Tuputcyn

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/
!function(t){if("object"==typeof exports&&"undefined"!=typeof module)module.exports=t();else if("function"==typeof define&&define.amd)define([],t);else{("undefined"!=typeof window?window:"undefined"!=typeof global?global:"undefined"!=typeof self?self:this).pako=t()}}(function(){return function r(s,o,l){function h(e,t){if(!o[e]){if(!s[e]){var a="function"==typeof require&&require;if(!t&&a)return a(e,!0);if(d)return d(e,!0);var i=new Error("Cannot find module '"+e+"'");throw i.code="MODULE_NOT_FOUND",i}var n=o[e]={exports:{}};s[e][0].call(n.exports,function(t){return h(s[e][1][t]||t)},n,n.exports,r,s,o,l)}return o[e].exports}for(var d="function"==typeof require&&require,t=0;t<l.length;t++)h(l[t]);return h}({1:[function(t,e,a){"use strict";var s=t("./zlib/deflate"),o=t("./utils/common"),l=t("./utils/strings"),n=t("./zlib/messages"),r=t("./zlib/zstream"),h=Object.prototype.toString,d=0,f=-1,_=0,u=8;function c(t){if(!(this instanceof c))return new c(t);this.options=o.assign({level:f,method:u,chunkSize:16384,windowBits:15,memLevel:8,strategy:_,to:""},t||{});var e=this.options;e.raw&&0<e.windowBits?e.windowBits=-e.windowBits:e.gzip&&0<e.windowBits&&e.windowBits<16&&(e.windowBits+=16),this.err=0,this.msg="",this.ended=!1,this.chunks=[],this.strm=new r,this.strm.avail_out=0;var a=s.deflateInit2(this.strm,e.level,e.method,e.windowBits,e.memLevel,e.strategy);if(a!==d)throw new Error(n[a]);if(e.header&&s.deflateSetHeader(this.strm,e.header),e.dictionary){var i;if(i="string"==typeof e.dictionary?l.string2buf(e.dictionary):"[object ArrayBuffer]"===h.call(e.dictionary)?new Uint8Array(e.dictionary):e.dictionary,(a=s.deflateSetDictionary(this.strm,i))!==d)throw new Error(n[a]);this._dict_set=!0}}function i(t,e){var a=new c(e);if(a.push(t,!0),a.err)throw a.msg||n[a.err];return a.result}c.prototype.push=function(t,e){var a,i,n=this.strm,r=this.options.chunkSize;if(this.ended)return!1;i=e===~~e?e:!0===e?4:0,"string"==typeof t?n.input=l.string2buf(t):"[object ArrayBuffer]"===h.call(t)?n.input=new Uint8Array(t):n.input=t,n.next_in=0,n.avail_in=n.input.length;do{if(0===n.avail_out&&(n.output=new o.Buf8(r),n.next_out=0,n.avail_out=r),1!==(a=s.deflate(n,i))&&a!==d)return this.onEnd(a),!(this.ended=!0);0!==n.avail_out&&(0!==n.avail_in||4!==i&&2!==i)||("string"===this.options.to?this.onData(l.buf2binstring(o.shrinkBuf(n.output,n.next_out))):this.onData(o.shrinkBuf(n.output,n.next_out)))}while((0<n.avail_in||0===n.avail_out)&&1!==a);return 4===i?(a=s.deflateEnd(this.strm),this.onEnd(a),this.ended=!0,a===d):2!==i||(this.onEnd(d),!(n.avail_out=0))},c.prototype.onData=function(t){this.chunks.push(t)},c.prototype.onEnd=function(t){t===d&&("string"===this.options.to?this.result=this.chunks.join(""):this.result=o.flattenChunks(this.chunks)),this.chunks=[],this.err=t,this.msg=this.strm.msg},a.Deflate=c,a.deflate=i,a.deflateRaw=function(t,e){return(e=e||{}).raw=!0,i(t,e)},a.gzip=function(t,e){return(e=e||{}).gzip=!0,i(t,e)}},{"./utils/common":3,"./utils/strings":4,"./zlib/deflate":8,"./zlib/messages":13,"./zlib/zstream":15}],2:[function(t,e,a){"use strict";var f=t("./zlib/inflate"),_=t("./utils/common"),u=t("./utils/strings"),c=t("./zlib/constants"),i=t("./zlib/messages"),n=t("./zlib/zstream"),r=t("./zlib/gzheader"),b=Object.prototype.toString;function s(t){if(!(this instanceof s))return new s(t);this.options=_.assign({chunkSize:16384,windowBits:0,to:""},t||{});var e=this.options;e.raw&&0<=e.windowBits&&e.windowBits<16&&(e.windowBits=-e.windowBits,0===e.windowBits&&(e.windowBits=-15)),!(0<=e.windowBits&&e.windowBits<16)||t&&t.windowBits||(e.windowBits+=32),15<e.windowBits&&e.windowBits<48&&0==(15&e.windowBits)&&(e.windowBits|=15),this.err=0,this.msg="",this.ended=!1,this.chunks=[],this.strm=new n,this.strm.avail_out=0;var a=f.inflateInit2(this.strm,e.windowBits);if(a!==c.Z_OK)throw new Error(i[a]);if(this.header=new r,f.inflateGetHeader(this.strm,this.header),e.dictionary&&("string"==typeof e.dictionary?e.dictionary=u.string2buf(e.dictionary):"[object ArrayBuffer]"===b.call(e.dictionary)&&(e.dictionary=new Uint8Array(e.dictionary)),e.raw&&(a=f.inflateSetDictionary(this.strm,e.dictionary))!==c.Z_OK))throw new Error(i[a])}function o(t,e){var a=new s(e);if(a.push(t,!0),a.err)throw a.msg||i[a.err];return a.result}s.prototype.push=function(t,e){var a,i,n,r,s,o=this.strm,l=this.options.chunkSize,h=this.options.dictionary,d=!1;if(this.ended)return!1;i=e===~~e?e:!0===e?c.Z_FINISH:c.Z_NO_FLUSH,"string"==typeof t?o.input=u.binstring2buf(t):"[object ArrayBuffer]"===b.call(t)?o.input=new Uint8Array(t):o.input=t,o.next_in=0,o.avail_in=o.input.length;do{if(0===o.avail_out&&(o.output=new _.Buf8(l),o.next_out=0,o.avail_out=l),(a=f.inflate(o,c.Z_NO_FLUSH))===c.Z_NEED_DICT&&h&&(a=f.inflateSetDictionary(this.strm,h)),a===c.Z_BUF_ERROR&&!0===d&&(a=c.Z_OK,d=!1),a!==c.Z_STREAM_END&&a!==c.Z_OK)return this.onEnd(a),!(this.ended=!0);o.next_out&&(0!==o.avail_out&&a!==c.Z_STREAM_END&&(0!==o.avail_in||i!==c.Z_FINISH&&i!==c.Z_SYNC_FLUSH)||("string"===this.options.to?(n=u.utf8border(o.output,o.next_out),r=o.next_out-n,s=u.buf2string(o.output,n),o.next_out=r,o.avail_out=l-r,r&&_.arraySet(o.output,o.output,n,r,0),this.onData(s)):this.onData(_.shrinkBuf(o.output,o.next_out)))),0===o.avail_in&&0===o.avail_out&&(d=!0)}while((0<o.avail_in||0===o.avail_out)&&a!==c.Z_STREAM_END);return a===c.Z_STREAM_END&&(i=c.Z_FINISH),i===c.Z_FINISH?(a=f.inflateEnd(this.strm),this.onEnd(a),this.ended=!0,a===c.Z_OK):i!==c.Z_SYNC_FLUSH||(this.onEnd(c.Z_OK),!(o.avail_out=0))},s.prototype.onData=function(t){this.chunks.push(t)},s.prototype.onEnd=function(t){t===c.Z_OK&&("string"===this.options.to?this.result=this.chunks.join(""):this.result=_.flattenChunks(this.chunks)),this.chunks=[],this.err=t,this.msg=this.strm.msg},a.Inflate=s,a.inflate=o,a.inflateRaw=function(t,e){return(e=e||{}).raw=!0,o(t,e)},a.ungzip=o},{"./utils/common":3,"./utils/strings":4,"./zlib/constants":6,"./zlib/gzheader":9,"./zlib/inflate":11,"./zlib/messages":13,"./zlib/zstream":15}],3:[function(t,e,a){"use strict";var i="undefined"!=typeof Uint8Array&&"undefined"!=typeof Uint16Array&&"undefined"!=typeof Int32Array;a.assign=function(t){for(var e,a,i=Array.prototype.slice.call(arguments,1);i.length;){var n=i.shift();if(n){if("object"!=typeof n)throw new TypeError(n+"must be non-object");for(var r in n)e=n,a=r,Object.prototype.hasOwnProperty.call(e,a)&&(t[r]=n[r])}}return t},a.shrinkBuf=function(t,e){return t.length===e?t:t.subarray?t.subarray(0,e):(t.length=e,t)};var n={arraySet:function(t,e,a,i,n){if(e.subarray&&t.subarray)t.set(e.subarray(a,a+i),n);else for(var r=0;r<i;r++)t[n+r]=e[a+r]},flattenChunks:function(t){var e,a,i,n,r,s;for(e=i=0,a=t.length;e<a;e++)i+=t[e].length;for(s=new Uint8Array(i),e=n=0,a=t.length;e<a;e++)r=t[e],s.set(r,n),n+=r.length;return s}},r={arraySet:function(t,e,a,i,n){for(var r=0;r<i;r++)t[n+r]=e[a+r]},flattenChunks:function(t){return[].concat.apply([],t)}};a.setTyped=function(t){t?(a.Buf8=Uint8Array,a.Buf16=Uint16Array,a.Buf32=Int32Array,a.assign(a,n)):(a.Buf8=Array,a.Buf16=Array,a.Buf32=Array,a.assign(a,r))},a.setTyped(i)},{}],4:[function(t,e,a){"use strict";var l=t("./common"),n=!0,r=!0;try{String.fromCharCode.apply(null,[0])}catch(t){n=!1}try{String.fromCharCode.apply(null,new Uint8Array(1))}catch(t){r=!1}for(var h=new l.Buf8(256),i=0;i<256;i++)h[i]=252<=i?6:248<=i?5:240<=i?4:224<=i?3:192<=i?2:1;function d(t,e){if(e<65534&&(t.subarray&&r||!t.subarray&&n))return String.fromCharCode.apply(null,l.shrinkBuf(t,e));for(var a="",i=0;i<e;i++)a+=String.fromCharCode(t[i]);return a}h[254]=h[254]=1,a.string2buf=function(t){var e,a,i,n,r,s=t.length,o=0;for(n=0;n<s;n++)55296==(64512&(a=t.charCodeAt(n)))&&n+1<s&&56320==(64512&(i=t.charCodeAt(n+1)))&&(a=65536+(a-55296<<10)+(i-56320),n++),o+=a<128?1:a<2048?2:a<65536?3:4;for(e=new l.Buf8(o),n=r=0;r<o;n++)55296==(64512&(a=t.charCodeAt(n)))&&n+1<s&&56320==(64512&(i=t.charCodeAt(n+1)))&&(a=65536+(a-55296<<10)+(i-56320),n++),a<128?e[r++]=a:(a<2048?e[r++]=192|a>>>6:(a<65536?e[r++]=224|a>>>12:(e[r++]=240|a>>>18,e[r++]=128|a>>>12&63),e[r++]=128|a>>>6&63),e[r++]=128|63&a);return e},a.buf2binstring=function(t){return d(t,t.length)},a.binstring2buf=function(t){for(var e=new l.Buf8(t.length),a=0,i=e.length;a<i;a++)e[a]=t.charCodeAt(a);return e},a.buf2string=function(t,e){var a,i,n,r,s=e||t.length,o=new Array(2*s);for(a=i=0;a<s;)if((n=t[a++])<128)o[i++]=n;else if(4<(r=h[n]))o[i++]=65533,a+=r-1;else{for(n&=2===r?31:3===r?15:7;1<r&&a<s;)n=n<<6|63&t[a++],r--;1<r?o[i++]=65533:n<65536?o[i++]=n:(n-=65536,o[i++]=55296|n>>10&1023,o[i++]=56320|1023&n)}return d(o,i)},a.utf8border=function(t,e){var a;for((e=e||t.length)>t.length&&(e=t.length),a=e-1;0<=a&&128==(192&t[a]);)a--;return a<0?e:0===a?e:a+h[t[a]]>e?a:e}},{"./common":3}],5:[function(t,e,a){"use strict";e.exports=function(t,e,a,i){for(var n=65535&t|0,r=t>>>16&65535|0,s=0;0!==a;){for(a-=s=2e3<a?2e3:a;r=r+(n=n+e[i++]|0)|0,--s;);n%=65521,r%=65521}return n|r<<16|0}},{}],6:[function(t,e,a){"use strict";e.exports={Z_NO_FLUSH:0,Z_PARTIAL_FLUSH:1,Z_SYNC_FLUSH:2,Z_FULL_FLUSH:3,Z_FINISH:4,Z_BLOCK:5,Z_TREES:6,Z_OK:0,Z_STREAM_END:1,Z_NEED_DICT:2,Z_ERRNO:-1,Z_STREAM_ERROR:-2,Z_DATA_ERROR:-3,Z_BUF_ERROR:-5,Z_NO_COMPRESSION:0,Z_BEST_SPEED:1,Z_BEST_COMPRESSION:9,Z_DEFAULT_COMPRESSION:-1,Z_FILTERED:1,Z_HUFFMAN_ONLY:2,Z_RLE:3,Z_FIXED:4,Z_DEFAULT_STRATEGY:0,Z_BINARY:0,Z_TEXT:1,Z_UNKNOWN:2,Z_DEFLATED:8}},{}],7:[function(t,e,a){"use strict";var o=function(){for(var t,e=[],a=0;a<256;a++){t=a;for(var i=0;i<8;i++)t=1&t?3988292384^t>>>1:t>>>1;e[a]=t}return e}();e.exports=function(t,e,a,i){var n=o,r=i+a;t^=-1;for(var s=i;s<r;s++)t=t>>>8^n[255&(t^e[s])];return-1^t}},{}],8:[function(t,e,a){"use strict";var l,_=t("../utils/common"),h=t("./trees"),u=t("./adler32"),c=t("./crc32"),i=t("./messages"),d=0,f=4,b=0,g=-2,m=-1,w=4,n=2,p=8,v=9,r=286,s=30,o=19,k=2*r+1,y=15,x=3,z=258,B=z+x+1,S=42,E=113,A=1,Z=2,R=3,C=4;function N(t,e){return t.msg=i[e],e}function O(t){return(t<<1)-(4<t?9:0)}function D(t){for(var e=t.length;0<=--e;)t[e]=0}function I(t){var e=t.state,a=e.pending;a>t.avail_out&&(a=t.avail_out),0!==a&&(_.arraySet(t.output,e.pending_buf,e.pending_out,a,t.next_out),t.next_out+=a,e.pending_out+=a,t.total_out+=a,t.avail_out-=a,e.pending-=a,0===e.pending&&(e.pending_out=0))}function U(t,e){h._tr_flush_block(t,0<=t.block_start?t.block_start:-1,t.strstart-t.block_start,e),t.block_start=t.strstart,I(t.strm)}function T(t,e){t.pending_buf[t.pending++]=e}function F(t,e){t.pending_buf[t.pending++]=e>>>8&255,t.pending_buf[t.pending++]=255&e}function L(t,e){var a,i,n=t.max_chain_length,r=t.strstart,s=t.prev_length,o=t.nice_match,l=t.strstart>t.w_size-B?t.strstart-(t.w_size-B):0,h=t.window,d=t.w_mask,f=t.prev,_=t.strstart+z,u=h[r+s-1],c=h[r+s];t.prev_length>=t.good_match&&(n>>=2),o>t.lookahead&&(o=t.lookahead);do{if(h[(a=e)+s]===c&&h[a+s-1]===u&&h[a]===h[r]&&h[++a]===h[r+1]){r+=2,a++;do{}while(h[++r]===h[++a]&&h[++r]===h[++a]&&h[++r]===h[++a]&&h[++r]===h[++a]&&h[++r]===h[++a]&&h[++r]===h[++a]&&h[++r]===h[++a]&&h[++r]===h[++a]&&r<_);if(i=z-(_-r),r=_-z,s<i){if(t.match_start=e,o<=(s=i))break;u=h[r+s-1],c=h[r+s]}}}while((e=f[e&d])>l&&0!=--n);return s<=t.lookahead?s:t.lookahead}function H(t){var e,a,i,n,r,s,o,l,h,d,f=t.w_size;do{if(n=t.window_size-t.lookahead-t.strstart,t.strstart>=f+(f-B)){for(_.arraySet(t.window,t.window,f,f,0),t.match_start-=f,t.strstart-=f,t.block_start-=f,e=a=t.hash_size;i=t.head[--e],t.head[e]=f<=i?i-f:0,--a;);for(e=a=f;i=t.prev[--e],t.prev[e]=f<=i?i-f:0,--a;);n+=f}if(0===t.strm.avail_in)break;if(s=t.strm,o=t.window,l=t.strstart+t.lookahead,h=n,d=void 0,d=s.avail_in,h<d&&(d=h),a=0===d?0:(s.avail_in-=d,_.arraySet(o,s.input,s.next_in,d,l),1===s.state.wrap?s.adler=u(s.adler,o,d,l):2===s.state.wrap&&(s.adler=c(s.adler,o,d,l)),s.next_in+=d,s.total_in+=d,d),t.lookahead+=a,t.lookahead+t.insert>=x)for(r=t.strstart-t.insert,t.ins_h=t.window[r],t.ins_h=(t.ins_h<<t.hash_shift^t.window[r+1])&t.hash_mask;t.insert&&(t.ins_h=(t.ins_h<<t.hash_shift^t.window[r+x-1])&t.hash_mask,t.prev[r&t.w_mask]=t.head[t.ins_h],t.head[t.ins_h]=r,r++,t.insert--,!(t.lookahead+t.insert<x)););}while(t.lookahead<B&&0!==t.strm.avail_in)}function j(t,e){for(var a,i;;){if(t.lookahead<B){if(H(t),t.lookahead<B&&e===d)return A;if(0===t.lookahead)break}if(a=0,t.lookahead>=x&&(t.ins_h=(t.ins_h<<t.hash_shift^t.window[t.strstart+x-1])&t.hash_mask,a=t.prev[t.strstart&t.w_mask]=t.head[t.ins_h],t.head[t.ins_h]=t.strstart),0!==a&&t.strstart-a<=t.w_size-B&&(t.match_length=L(t,a)),t.match_length>=x)if(i=h._tr_tally(t,t.strstart-t.match_start,t.match_length-x),t.lookahead-=t.match_length,t.match_length<=t.max_lazy_match&&t.lookahead>=x){for(t.match_length--;t.strstart++,t.ins_h=(t.ins_h<<t.hash_shift^t.window[t.strstart+x-1])&t.hash_mask,a=t.prev[t.strstart&t.w_mask]=t.head[t.ins_h],t.head[t.ins_h]=t.strstart,0!=--t.match_length;);t.strstart++}else t.strstart+=t.match_length,t.match_length=0,t.ins_h=t.window[t.strstart],t.ins_h=(t.ins_h<<t.hash_shift^t.window[t.strstart+1])&t.hash_mask;else i=h._tr_tally(t,0,t.window[t.strstart]),t.lookahead--,t.strstart++;if(i&&(U(t,!1),0===t.strm.avail_out))return A}return t.insert=t.strstart<x-1?t.strstart:x-1,e===f?(U(t,!0),0===t.strm.avail_out?R:C):t.last_lit&&(U(t,!1),0===t.strm.avail_out)?A:Z}function K(t,e){for(var a,i,n;;){if(t.lookahead<B){if(H(t),t.lookahead<B&&e===d)return A;if(0===t.lookahead)break}if(a=0,t.lookahead>=x&&(t.ins_h=(t.ins_h<<t.hash_shift^t.window[t.strstart+x-1])&t.hash_mask,a=t.prev[t.strstart&t.w_mask]=t.head[t.ins_h],t.head[t.ins_h]=t.strstart),t.prev_length=t.match_length,t.prev_match=t.match_start,t.match_length=x-1,0!==a&&t.prev_length<t.max_lazy_match&&t.strstart-a<=t.w_size-B&&(t.match_length=L(t,a),t.match_length<=5&&(1===t.strategy||t.match_length===x&&4096<t.strstart-t.match_start)&&(t.match_length=x-1)),t.prev_length>=x&&t.match_length<=t.prev_length){for(n=t.strstart+t.lookahead-x,i=h._tr_tally(t,t.strstart-1-t.prev_match,t.prev_length-x),t.lookahead-=t.prev_length-1,t.prev_length-=2;++t.strstart<=n&&(t.ins_h=(t.ins_h<<t.hash_shift^t.window[t.strstart+x-1])&t.hash_mask,a=t.prev[t.strstart&t.w_mask]=t.head[t.ins_h],t.head[t.ins_h]=t.strstart),0!=--t.prev_length;);if(t.match_available=0,t.match_length=x-1,t.strstart++,i&&(U(t,!1),0===t.strm.avail_out))return A}else if(t.match_available){if((i=h._tr_tally(t,0,t.window[t.strstart-1]))&&U(t,!1),t.strstart++,t.lookahead--,0===t.strm.avail_out)return A}else t.match_available=1,t.strstart++,t.lookahead--}return t.match_available&&(i=h._tr_tally(t,0,t.window[t.strstart-1]),t.match_available=0),t.insert=t.strstart<x-1?t.strstart:x-1,e===f?(U(t,!0),0===t.strm.avail_out?R:C):t.last_lit&&(U(t,!1),0===t.strm.avail_out)?A:Z}function M(t,e,a,i,n){this.good_length=t,this.max_lazy=e,this.nice_length=a,this.max_chain=i,this.func=n}function P(){this.strm=null,this.status=0,this.pending_buf=null,this.pending_buf_size=0,this.pending_out=0,this.pending=0,this.wrap=0,this.gzhead=null,this.gzindex=0,this.method=p,this.last_flush=-1,this.w_size=0,this.w_bits=0,this.w_mask=0,this.window=null,this.window_size=0,this.prev=null,this.head=null,this.ins_h=0,this.hash_size=0,this.hash_bits=0,this.hash_mask=0,this.hash_shift=0,this.block_start=0,this.match_length=0,this.prev_match=0,this.match_available=0,this.strstart=0,this.match_start=0,this.lookahead=0,this.prev_length=0,this.max_chain_length=0,this.max_lazy_match=0,this.level=0,this.strategy=0,this.good_match=0,this.nice_match=0,this.dyn_ltree=new _.Buf16(2*k),this.dyn_dtree=new _.Buf16(2*(2*s+1)),this.bl_tree=new _.Buf16(2*(2*o+1)),D(this.dyn_ltree),D(this.dyn_dtree),D(this.bl_tree),this.l_desc=null,this.d_desc=null,this.bl_desc=null,this.bl_count=new _.Buf16(y+1),this.heap=new _.Buf16(2*r+1),D(this.heap),this.heap_len=0,this.heap_max=0,this.depth=new _.Buf16(2*r+1),D(this.depth),this.l_buf=0,this.lit_bufsize=0,this.last_lit=0,this.d_buf=0,this.opt_len=0,this.static_len=0,this.matches=0,this.insert=0,this.bi_buf=0,this.bi_valid=0}function Y(t){var e;return t&&t.state?(t.total_in=t.total_out=0,t.data_type=n,(e=t.state).pending=0,e.pending_out=0,e.wrap<0&&(e.wrap=-e.wrap),e.status=e.wrap?S:E,t.adler=2===e.wrap?0:1,e.last_flush=d,h._tr_init(e),b):N(t,g)}function q(t){var e,a=Y(t);return a===b&&((e=t.state).window_size=2*e.w_size,D(e.head),e.max_lazy_match=l[e.level].max_lazy,e.good_match=l[e.level].good_length,e.nice_match=l[e.level].nice_length,e.max_chain_length=l[e.level].max_chain,e.strstart=0,e.block_start=0,e.lookahead=0,e.insert=0,e.match_length=e.prev_length=x-1,e.match_available=0,e.ins_h=0),a}function G(t,e,a,i,n,r){if(!t)return g;var s=1;if(e===m&&(e=6),i<0?(s=0,i=-i):15<i&&(s=2,i-=16),n<1||v<n||a!==p||i<8||15<i||e<0||9<e||r<0||w<r)return N(t,g);8===i&&(i=9);var o=new P;return(t.state=o).strm=t,o.wrap=s,o.gzhead=null,o.w_bits=i,o.w_size=1<<o.w_bits,o.w_mask=o.w_size-1,o.hash_bits=n+7,o.hash_size=1<<o.hash_bits,o.hash_mask=o.hash_size-1,o.hash_shift=~~((o.hash_bits+x-1)/x),o.window=new _.Buf8(2*o.w_size),o.head=new _.Buf16(o.hash_size),o.prev=new _.Buf16(o.w_size),o.lit_bufsize=1<<n+6,o.pending_buf_size=4*o.lit_bufsize,o.pending_buf=new _.Buf8(o.pending_buf_size),o.d_buf=1*o.lit_bufsize,o.l_buf=3*o.lit_bufsize,o.level=e,o.strategy=r,o.method=a,q(t)}l=[new M(0,0,0,0,function(t,e){var a=65535;for(a>t.pending_buf_size-5&&(a=t.pending_buf_size-5);;){if(t.lookahead<=1){if(H(t),0===t.lookahead&&e===d)return A;if(0===t.lookahead)break}t.strstart+=t.lookahead,t.lookahead=0;var i=t.block_start+a;if((0===t.strstart||t.strstart>=i)&&(t.lookahead=t.strstart-i,t.strstart=i,U(t,!1),0===t.strm.avail_out))return A;if(t.strstart-t.block_start>=t.w_size-B&&(U(t,!1),0===t.strm.avail_out))return A}return t.insert=0,e===f?(U(t,!0),0===t.strm.avail_out?R:C):(t.strstart>t.block_start&&(U(t,!1),t.strm.avail_out),A)}),new M(4,4,8,4,j),new M(4,5,16,8,j),new M(4,6,32,32,j),new M(4,4,16,16,K),new M(8,16,32,32,K),new M(8,16,128,128,K),new M(8,32,128,256,K),new M(32,128,258,1024,K),new M(32,258,258,4096,K)],a.deflateInit=function(t,e){return G(t,e,p,15,8,0)},a.deflateInit2=G,a.deflateReset=q,a.deflateResetKeep=Y,a.deflateSetHeader=function(t,e){return t&&t.state?2!==t.state.wrap?g:(t.state.gzhead=e,b):g},a.deflate=function(t,e){var a,i,n,r;if(!t||!t.state||5<e||e<0)return t?N(t,g):g;if(i=t.state,!t.output||!t.input&&0!==t.avail_in||666===i.status&&e!==f)return N(t,0===t.avail_out?-5:g);if(i.strm=t,a=i.last_flush,i.last_flush=e,i.status===S)if(2===i.wrap)t.adler=0,T(i,31),T(i,139),T(i,8),i.gzhead?(T(i,(i.gzhead.text?1:0)+(i.gzhead.hcrc?2:0)+(i.gzhead.extra?4:0)+(i.gzhead.name?8:0)+(i.gzhead.comment?16:0)),T(i,255&i.gzhead.time),T(i,i.gzhead.time>>8&255),T(i,i.gzhead.time>>16&255),T(i,i.gzhead.time>>24&255),T(i,9===i.level?2:2<=i.strategy||i.level<2?4:0),T(i,255&i.gzhead.os),i.gzhead.extra&&i.gzhead.extra.length&&(T(i,255&i.gzhead.extra.length),T(i,i.gzhead.extra.length>>8&255)),i.gzhead.hcrc&&(t.adler=c(t.adler,i.pending_buf,i.pending,0)),i.gzindex=0,i.status=69):(T(i,0),T(i,0),T(i,0),T(i,0),T(i,0),T(i,9===i.level?2:2<=i.strategy||i.level<2?4:0),T(i,3),i.status=E);else{var s=p+(i.w_bits-8<<4)<<8;s|=(2<=i.strategy||i.level<2?0:i.level<6?1:6===i.level?2:3)<<6,0!==i.strstart&&(s|=32),s+=31-s%31,i.status=E,F(i,s),0!==i.strstart&&(F(i,t.adler>>>16),F(i,65535&t.adler)),t.adler=1}if(69===i.status)if(i.gzhead.extra){for(n=i.pending;i.gzindex<(65535&i.gzhead.extra.length)&&(i.pending!==i.pending_buf_size||(i.gzhead.hcrc&&i.pending>n&&(t.adler=c(t.adler,i.pending_buf,i.pending-n,n)),I(t),n=i.pending,i.pending!==i.pending_buf_size));)T(i,255&i.gzhead.extra[i.gzindex]),i.gzindex++;i.gzhead.hcrc&&i.pending>n&&(t.adler=c(t.adler,i.pending_buf,i.pending-n,n)),i.gzindex===i.gzhead.extra.length&&(i.gzindex=0,i.status=73)}else i.status=73;if(73===i.status)if(i.gzhead.name){n=i.pending;do{if(i.pending===i.pending_buf_size&&(i.gzhead.hcrc&&i.pending>n&&(t.adler=c(t.adler,i.pending_buf,i.pending-n,n)),I(t),n=i.pending,i.pending===i.pending_buf_size)){r=1;break}T(i,r=i.gzindex<i.gzhead.name.length?255&i.gzhead.name.charCodeAt(i.gzindex++):0)}while(0!==r);i.gzhead.hcrc&&i.pending>n&&(t.adler=c(t.adler,i.pending_buf,i.pending-n,n)),0===r&&(i.gzindex=0,i.status=91)}else i.status=91;if(91===i.status)if(i.gzhead.comment){n=i.pending;do{if(i.pending===i.pending_buf_size&&(i.gzhead.hcrc&&i.pending>n&&(t.adler=c(t.adler,i.pending_buf,i.pending-n,n)),I(t),n=i.pending,i.pending===i.pending_buf_size)){r=1;break}T(i,r=i.gzindex<i.gzhead.comment.length?255&i.gzhead.comment.charCodeAt(i.gzindex++):0)}while(0!==r);i.gzhead.hcrc&&i.pending>n&&(t.adler=c(t.adler,i.pending_buf,i.pending-n,n)),0===r&&(i.status=103)}else i.status=103;if(103===i.status&&(i.gzhead.hcrc?(i.pending+2>i.pending_buf_size&&I(t),i.pending+2<=i.pending_buf_size&&(T(i,255&t.adler),T(i,t.adler>>8&255),t.adler=0,i.status=E)):i.status=E),0!==i.pending){if(I(t),0===t.avail_out)return i.last_flush=-1,b}else if(0===t.avail_in&&O(e)<=O(a)&&e!==f)return N(t,-5);if(666===i.status&&0!==t.avail_in)return N(t,-5);if(0!==t.avail_in||0!==i.lookahead||e!==d&&666!==i.status){var o=2===i.strategy?function(t,e){for(var a;;){if(0===t.lookahead&&(H(t),0===t.lookahead)){if(e===d)return A;break}if(t.match_length=0,a=h._tr_tally(t,0,t.window[t.strstart]),t.lookahead--,t.strstart++,a&&(U(t,!1),0===t.strm.avail_out))return A}return t.insert=0,e===f?(U(t,!0),0===t.strm.avail_out?R:C):t.last_lit&&(U(t,!1),0===t.strm.avail_out)?A:Z}(i,e):3===i.strategy?function(t,e){for(var a,i,n,r,s=t.window;;){if(t.lookahead<=z){if(H(t),t.lookahead<=z&&e===d)return A;if(0===t.lookahead)break}if(t.match_length=0,t.lookahead>=x&&0<t.strstart&&(i=s[n=t.strstart-1])===s[++n]&&i===s[++n]&&i===s[++n]){r=t.strstart+z;do{}while(i===s[++n]&&i===s[++n]&&i===s[++n]&&i===s[++n]&&i===s[++n]&&i===s[++n]&&i===s[++n]&&i===s[++n]&&n<r);t.match_length=z-(r-n),t.match_length>t.lookahead&&(t.match_length=t.lookahead)}if(t.match_length>=x?(a=h._tr_tally(t,1,t.match_length-x),t.lookahead-=t.match_length,t.strstart+=t.match_length,t.match_length=0):(a=h._tr_tally(t,0,t.window[t.strstart]),t.lookahead--,t.strstart++),a&&(U(t,!1),0===t.strm.avail_out))return A}return t.insert=0,e===f?(U(t,!0),0===t.strm.avail_out?R:C):t.last_lit&&(U(t,!1),0===t.strm.avail_out)?A:Z}(i,e):l[i.level].func(i,e);if(o!==R&&o!==C||(i.status=666),o===A||o===R)return 0===t.avail_out&&(i.last_flush=-1),b;if(o===Z&&(1===e?h._tr_align(i):5!==e&&(h._tr_stored_block(i,0,0,!1),3===e&&(D(i.head),0===i.lookahead&&(i.strstart=0,i.block_start=0,i.insert=0))),I(t),0===t.avail_out))return i.last_flush=-1,b}return e!==f?b:i.wrap<=0?1:(2===i.wrap?(T(i,255&t.adler),T(i,t.adler>>8&255),T(i,t.adler>>16&255),T(i,t.adler>>24&255),T(i,255&t.total_in),T(i,t.total_in>>8&255),T(i,t.total_in>>16&255),T(i,t.total_in>>24&255)):(F(i,t.adler>>>16),F(i,65535&t.adler)),I(t),0<i.wrap&&(i.wrap=-i.wrap),0!==i.pending?b:1)},a.deflateEnd=function(t){var e;return t&&t.state?(e=t.state.status)!==S&&69!==e&&73!==e&&91!==e&&103!==e&&e!==E&&666!==e?N(t,g):(t.state=null,e===E?N(t,-3):b):g},a.deflateSetDictionary=function(t,e){var a,i,n,r,s,o,l,h,d=e.length;if(!t||!t.state)return g;if(2===(r=(a=t.state).wrap)||1===r&&a.status!==S||a.lookahead)return g;for(1===r&&(t.adler=u(t.adler,e,d,0)),a.wrap=0,d>=a.w_size&&(0===r&&(D(a.head),a.strstart=0,a.block_start=0,a.insert=0),h=new _.Buf8(a.w_size),_.arraySet(h,e,d-a.w_size,a.w_size,0),e=h,d=a.w_size),s=t.avail_in,o=t.next_in,l=t.input,t.avail_in=d,t.next_in=0,t.input=e,H(a);a.lookahead>=x;){for(i=a.strstart,n=a.lookahead-(x-1);a.ins_h=(a.ins_h<<a.hash_shift^a.window[i+x-1])&a.hash_mask,a.prev[i&a.w_mask]=a.head[a.ins_h],a.head[a.ins_h]=i,i++,--n;);a.strstart=i,a.lookahead=x-1,H(a)}return a.strstart+=a.lookahead,a.block_start=a.strstart,a.insert=a.lookahead,a.lookahead=0,a.match_length=a.prev_length=x-1,a.match_available=0,t.next_in=o,t.input=l,t.avail_in=s,a.wrap=r,b},a.deflateInfo="pako deflate (from Nodeca project)"},{"../utils/common":3,"./adler32":5,"./crc32":7,"./messages":13,"./trees":14}],9:[function(t,e,a){"use strict";e.exports=function(){this.text=0,this.time=0,this.xflags=0,this.os=0,this.extra=null,this.extra_len=0,this.name="",this.comment="",this.hcrc=0,this.done=!1}},{}],10:[function(t,e,a){"use strict";e.exports=function(t,e){var a,i,n,r,s,o,l,h,d,f,_,u,c,b,g,m,w,p,v,k,y,x,z,B,S;a=t.state,i=t.next_in,B=t.input,n=i+(t.avail_in-5),r=t.next_out,S=t.output,s=r-(e-t.avail_out),o=r+(t.avail_out-257),l=a.dmax,h=a.wsize,d=a.whave,f=a.wnext,_=a.window,u=a.hold,c=a.bits,b=a.lencode,g=a.distcode,m=(1<<a.lenbits)-1,w=(1<<a.distbits)-1;t:do{c<15&&(u+=B[i++]<<c,c+=8,u+=B[i++]<<c,c+=8),p=b[u&m];e:for(;;){if(u>>>=v=p>>>24,c-=v,0===(v=p>>>16&255))S[r++]=65535&p;else{if(!(16&v)){if(0==(64&v)){p=b[(65535&p)+(u&(1<<v)-1)];continue e}if(32&v){a.mode=12;break t}t.msg="invalid literal/length code",a.mode=30;break t}k=65535&p,(v&=15)&&(c<v&&(u+=B[i++]<<c,c+=8),k+=u&(1<<v)-1,u>>>=v,c-=v),c<15&&(u+=B[i++]<<c,c+=8,u+=B[i++]<<c,c+=8),p=g[u&w];a:for(;;){if(u>>>=v=p>>>24,c-=v,!(16&(v=p>>>16&255))){if(0==(64&v)){p=g[(65535&p)+(u&(1<<v)-1)];continue a}t.msg="invalid distance code",a.mode=30;break t}if(y=65535&p,c<(v&=15)&&(u+=B[i++]<<c,(c+=8)<v&&(u+=B[i++]<<c,c+=8)),l<(y+=u&(1<<v)-1)){t.msg="invalid distance too far back",a.mode=30;break t}if(u>>>=v,c-=v,(v=r-s)<y){if(d<(v=y-v)&&a.sane){t.msg="invalid distance too far back",a.mode=30;break t}if(z=_,(x=0)===f){if(x+=h-v,v<k){for(k-=v;S[r++]=_[x++],--v;);x=r-y,z=S}}else if(f<v){if(x+=h+f-v,(v-=f)<k){for(k-=v;S[r++]=_[x++],--v;);if(x=0,f<k){for(k-=v=f;S[r++]=_[x++],--v;);x=r-y,z=S}}}else if(x+=f-v,v<k){for(k-=v;S[r++]=_[x++],--v;);x=r-y,z=S}for(;2<k;)S[r++]=z[x++],S[r++]=z[x++],S[r++]=z[x++],k-=3;k&&(S[r++]=z[x++],1<k&&(S[r++]=z[x++]))}else{for(x=r-y;S[r++]=S[x++],S[r++]=S[x++],S[r++]=S[x++],2<(k-=3););k&&(S[r++]=S[x++],1<k&&(S[r++]=S[x++]))}break}}break}}while(i<n&&r<o);i-=k=c>>3,u&=(1<<(c-=k<<3))-1,t.next_in=i,t.next_out=r,t.avail_in=i<n?n-i+5:5-(i-n),t.avail_out=r<o?o-r+257:257-(r-o),a.hold=u,a.bits=c}},{}],11:[function(t,e,a){"use strict";var Z=t("../utils/common"),R=t("./adler32"),C=t("./crc32"),N=t("./inffast"),O=t("./inftrees"),D=1,I=2,U=0,T=-2,F=1,i=852,n=592;function L(t){return(t>>>24&255)+(t>>>8&65280)+((65280&t)<<8)+((255&t)<<24)}function r(){this.mode=0,this.last=!1,this.wrap=0,this.havedict=!1,this.flags=0,this.dmax=0,this.check=0,this.total=0,this.head=null,this.wbits=0,this.wsize=0,this.whave=0,this.wnext=0,this.window=null,this.hold=0,this.bits=0,this.length=0,this.offset=0,this.extra=0,this.lencode=null,this.distcode=null,this.lenbits=0,this.distbits=0,this.ncode=0,this.nlen=0,this.ndist=0,this.have=0,this.next=null,this.lens=new Z.Buf16(320),this.work=new Z.Buf16(288),this.lendyn=null,this.distdyn=null,this.sane=0,this.back=0,this.was=0}function s(t){var e;return t&&t.state?(e=t.state,t.total_in=t.total_out=e.total=0,t.msg="",e.wrap&&(t.adler=1&e.wrap),e.mode=F,e.last=0,e.havedict=0,e.dmax=32768,e.head=null,e.hold=0,e.bits=0,e.lencode=e.lendyn=new Z.Buf32(i),e.distcode=e.distdyn=new Z.Buf32(n),e.sane=1,e.back=-1,U):T}function o(t){var e;return t&&t.state?((e=t.state).wsize=0,e.whave=0,e.wnext=0,s(t)):T}function l(t,e){var a,i;return t&&t.state?(i=t.state,e<0?(a=0,e=-e):(a=1+(e>>4),e<48&&(e&=15)),e&&(e<8||15<e)?T:(null!==i.window&&i.wbits!==e&&(i.window=null),i.wrap=a,i.wbits=e,o(t))):T}function h(t,e){var a,i;return t?(i=new r,(t.state=i).window=null,(a=l(t,e))!==U&&(t.state=null),a):T}var d,f,_=!0;function H(t){if(_){var e;for(d=new Z.Buf32(512),f=new Z.Buf32(32),e=0;e<144;)t.lens[e++]=8;for(;e<256;)t.lens[e++]=9;for(;e<280;)t.lens[e++]=7;for(;e<288;)t.lens[e++]=8;for(O(D,t.lens,0,288,d,0,t.work,{bits:9}),e=0;e<32;)t.lens[e++]=5;O(I,t.lens,0,32,f,0,t.work,{bits:5}),_=!1}t.lencode=d,t.lenbits=9,t.distcode=f,t.distbits=5}function j(t,e,a,i){var n,r=t.state;return null===r.window&&(r.wsize=1<<r.wbits,r.wnext=0,r.whave=0,r.window=new Z.Buf8(r.wsize)),i>=r.wsize?(Z.arraySet(r.window,e,a-r.wsize,r.wsize,0),r.wnext=0,r.whave=r.wsize):(i<(n=r.wsize-r.wnext)&&(n=i),Z.arraySet(r.window,e,a-i,n,r.wnext),(i-=n)?(Z.arraySet(r.window,e,a-i,i,0),r.wnext=i,r.whave=r.wsize):(r.wnext+=n,r.wnext===r.wsize&&(r.wnext=0),r.whave<r.wsize&&(r.whave+=n))),0}a.inflateReset=o,a.inflateReset2=l,a.inflateResetKeep=s,a.inflateInit=function(t){return h(t,15)},a.inflateInit2=h,a.inflate=function(t,e){var a,i,n,r,s,o,l,h,d,f,_,u,c,b,g,m,w,p,v,k,y,x,z,B,S=0,E=new Z.Buf8(4),A=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];if(!t||!t.state||!t.output||!t.input&&0!==t.avail_in)return T;12===(a=t.state).mode&&(a.mode=13),s=t.next_out,n=t.output,l=t.avail_out,r=t.next_in,i=t.input,o=t.avail_in,h=a.hold,d=a.bits,f=o,_=l,x=U;t:for(;;)switch(a.mode){case F:if(0===a.wrap){a.mode=13;break}for(;d<16;){if(0===o)break t;o--,h+=i[r++]<<d,d+=8}if(2&a.wrap&&35615===h){E[a.check=0]=255&h,E[1]=h>>>8&255,a.check=C(a.check,E,2,0),d=h=0,a.mode=2;break}if(a.flags=0,a.head&&(a.head.done=!1),!(1&a.wrap)||(((255&h)<<8)+(h>>8))%31){t.msg="incorrect header check",a.mode=30;break}if(8!=(15&h)){t.msg="unknown compression method",a.mode=30;break}if(d-=4,y=8+(15&(h>>>=4)),0===a.wbits)a.wbits=y;else if(y>a.wbits){t.msg="invalid window size",a.mode=30;break}a.dmax=1<<y,t.adler=a.check=1,a.mode=512&h?10:12,d=h=0;break;case 2:for(;d<16;){if(0===o)break t;o--,h+=i[r++]<<d,d+=8}if(a.flags=h,8!=(255&a.flags)){t.msg="unknown compression method",a.mode=30;break}if(57344&a.flags){t.msg="unknown header flags set",a.mode=30;break}a.head&&(a.head.text=h>>8&1),512&a.flags&&(E[0]=255&h,E[1]=h>>>8&255,a.check=C(a.check,E,2,0)),d=h=0,a.mode=3;case 3:for(;d<32;){if(0===o)break t;o--,h+=i[r++]<<d,d+=8}a.head&&(a.head.time=h),512&a.flags&&(E[0]=255&h,E[1]=h>>>8&255,E[2]=h>>>16&255,E[3]=h>>>24&255,a.check=C(a.check,E,4,0)),d=h=0,a.mode=4;case 4:for(;d<16;){if(0===o)break t;o--,h+=i[r++]<<d,d+=8}a.head&&(a.head.xflags=255&h,a.head.os=h>>8),512&a.flags&&(E[0]=255&h,E[1]=h>>>8&255,a.check=C(a.check,E,2,0)),d=h=0,a.mode=5;case 5:if(1024&a.flags){for(;d<16;){if(0===o)break t;o--,h+=i[r++]<<d,d+=8}a.length=h,a.head&&(a.head.extra_len=h),512&a.flags&&(E[0]=255&h,E[1]=h>>>8&255,a.check=C(a.check,E,2,0)),d=h=0}else a.head&&(a.head.extra=null);a.mode=6;case 6:if(1024&a.flags&&(o<(u=a.length)&&(u=o),u&&(a.head&&(y=a.head.extra_len-a.length,a.head.extra||(a.head.extra=new Array(a.head.extra_len)),Z.arraySet(a.head.extra,i,r,u,y)),512&a.flags&&(a.check=C(a.check,i,u,r)),o-=u,r+=u,a.length-=u),a.length))break t;a.length=0,a.mode=7;case 7:if(2048&a.flags){if(0===o)break t;for(u=0;y=i[r+u++],a.head&&y&&a.length<65536&&(a.head.name+=String.fromCharCode(y)),y&&u<o;);if(512&a.flags&&(a.check=C(a.check,i,u,r)),o-=u,r+=u,y)break t}else a.head&&(a.head.name=null);a.length=0,a.mode=8;case 8:if(4096&a.flags){if(0===o)break t;for(u=0;y=i[r+u++],a.head&&y&&a.length<65536&&(a.head.comment+=String.fromCharCode(y)),y&&u<o;);if(512&a.flags&&(a.check=C(a.check,i,u,r)),o-=u,r+=u,y)break t}else a.head&&(a.head.comment=null);a.mode=9;case 9:if(512&a.flags){for(;d<16;){if(0===o)break t;o--,h+=i[r++]<<d,d+=8}if(h!==(65535&a.check)){t.msg="header crc mismatch",a.mode=30;break}d=h=0}a.head&&(a.head.hcrc=a.flags>>9&1,a.head.done=!0),t.adler=a.check=0,a.mode=12;break;case 10:for(;d<32;){if(0===o)break t;o--,h+=i[r++]<<d,d+=8}t.adler=a.check=L(h),d=h=0,a.mode=11;case 11:if(0===a.havedict)return t.next_out=s,t.avail_out=l,t.next_in=r,t.avail_in=o,a.hold=h,a.bits=d,2;t.adler=a.check=1,a.mode=12;case 12:if(5===e||6===e)break t;case 13:if(a.last){h>>>=7&d,d-=7&d,a.mode=27;break}for(;d<3;){if(0===o)break t;o--,h+=i[r++]<<d,d+=8}switch(a.last=1&h,d-=1,3&(h>>>=1)){case 0:a.mode=14;break;case 1:if(H(a),a.mode=20,6!==e)break;h>>>=2,d-=2;break t;case 2:a.mode=17;break;case 3:t.msg="invalid block type",a.mode=30}h>>>=2,d-=2;break;case 14:for(h>>>=7&d,d-=7&d;d<32;){if(0===o)break t;o--,h+=i[r++]<<d,d+=8}if((65535&h)!=(h>>>16^65535)){t.msg="invalid stored block lengths",a.mode=30;break}if(a.length=65535&h,d=h=0,a.mode=15,6===e)break t;case 15:a.mode=16;case 16:if(u=a.length){if(o<u&&(u=o),l<u&&(u=l),0===u)break t;Z.arraySet(n,i,r,u,s),o-=u,r+=u,l-=u,s+=u,a.length-=u;break}a.mode=12;break;case 17:for(;d<14;){if(0===o)break t;o--,h+=i[r++]<<d,d+=8}if(a.nlen=257+(31&h),h>>>=5,d-=5,a.ndist=1+(31&h),h>>>=5,d-=5,a.ncode=4+(15&h),h>>>=4,d-=4,286<a.nlen||30<a.ndist){t.msg="too many length or distance symbols",a.mode=30;break}a.have=0,a.mode=18;case 18:for(;a.have<a.ncode;){for(;d<3;){if(0===o)break t;o--,h+=i[r++]<<d,d+=8}a.lens[A[a.have++]]=7&h,h>>>=3,d-=3}for(;a.have<19;)a.lens[A[a.have++]]=0;if(a.lencode=a.lendyn,a.lenbits=7,z={bits:a.lenbits},x=O(0,a.lens,0,19,a.lencode,0,a.work,z),a.lenbits=z.bits,x){t.msg="invalid code lengths set",a.mode=30;break}a.have=0,a.mode=19;case 19:for(;a.have<a.nlen+a.ndist;){for(;m=(S=a.lencode[h&(1<<a.lenbits)-1])>>>16&255,w=65535&S,!((g=S>>>24)<=d);){if(0===o)break t;o--,h+=i[r++]<<d,d+=8}if(w<16)h>>>=g,d-=g,a.lens[a.have++]=w;else{if(16===w){for(B=g+2;d<B;){if(0===o)break t;o--,h+=i[r++]<<d,d+=8}if(h>>>=g,d-=g,0===a.have){t.msg="invalid bit length repeat",a.mode=30;break}y=a.lens[a.have-1],u=3+(3&h),h>>>=2,d-=2}else if(17===w){for(B=g+3;d<B;){if(0===o)break t;o--,h+=i[r++]<<d,d+=8}d-=g,y=0,u=3+(7&(h>>>=g)),h>>>=3,d-=3}else{for(B=g+7;d<B;){if(0===o)break t;o--,h+=i[r++]<<d,d+=8}d-=g,y=0,u=11+(127&(h>>>=g)),h>>>=7,d-=7}if(a.have+u>a.nlen+a.ndist){t.msg="invalid bit length repeat",a.mode=30;break}for(;u--;)a.lens[a.have++]=y}}if(30===a.mode)break;if(0===a.lens[256]){t.msg="invalid code -- missing end-of-block",a.mode=30;break}if(a.lenbits=9,z={bits:a.lenbits},x=O(D,a.lens,0,a.nlen,a.lencode,0,a.work,z),a.lenbits=z.bits,x){t.msg="invalid literal/lengths set",a.mode=30;break}if(a.distbits=6,a.distcode=a.distdyn,z={bits:a.distbits},x=O(I,a.lens,a.nlen,a.ndist,a.distcode,0,a.work,z),a.distbits=z.bits,x){t.msg="invalid distances set",a.mode=30;break}if(a.mode=20,6===e)break t;case 20:a.mode=21;case 21:if(6<=o&&258<=l){t.next_out=s,t.avail_out=l,t.next_in=r,t.avail_in=o,a.hold=h,a.bits=d,N(t,_),s=t.next_out,n=t.output,l=t.avail_out,r=t.next_in,i=t.input,o=t.avail_in,h=a.hold,d=a.bits,12===a.mode&&(a.back=-1);break}for(a.back=0;m=(S=a.lencode[h&(1<<a.lenbits)-1])>>>16&255,w=65535&S,!((g=S>>>24)<=d);){if(0===o)break t;o--,h+=i[r++]<<d,d+=8}if(m&&0==(240&m)){for(p=g,v=m,k=w;m=(S=a.lencode[k+((h&(1<<p+v)-1)>>p)])>>>16&255,w=65535&S,!(p+(g=S>>>24)<=d);){if(0===o)break t;o--,h+=i[r++]<<d,d+=8}h>>>=p,d-=p,a.back+=p}if(h>>>=g,d-=g,a.back+=g,a.length=w,0===m){a.mode=26;break}if(32&m){a.back=-1,a.mode=12;break}if(64&m){t.msg="invalid literal/length code",a.mode=30;break}a.extra=15&m,a.mode=22;case 22:if(a.extra){for(B=a.extra;d<B;){if(0===o)break t;o--,h+=i[r++]<<d,d+=8}a.length+=h&(1<<a.extra)-1,h>>>=a.extra,d-=a.extra,a.back+=a.extra}a.was=a.length,a.mode=23;case 23:for(;m=(S=a.distcode[h&(1<<a.distbits)-1])>>>16&255,w=65535&S,!((g=S>>>24)<=d);){if(0===o)break t;o--,h+=i[r++]<<d,d+=8}if(0==(240&m)){for(p=g,v=m,k=w;m=(S=a.distcode[k+((h&(1<<p+v)-1)>>p)])>>>16&255,w=65535&S,!(p+(g=S>>>24)<=d);){if(0===o)break t;o--,h+=i[r++]<<d,d+=8}h>>>=p,d-=p,a.back+=p}if(h>>>=g,d-=g,a.back+=g,64&m){t.msg="invalid distance code",a.mode=30;break}a.offset=w,a.extra=15&m,a.mode=24;case 24:if(a.extra){for(B=a.extra;d<B;){if(0===o)break t;o--,h+=i[r++]<<d,d+=8}a.offset+=h&(1<<a.extra)-1,h>>>=a.extra,d-=a.extra,a.back+=a.extra}if(a.offset>a.dmax){t.msg="invalid distance too far back",a.mode=30;break}a.mode=25;case 25:if(0===l)break t;if(u=_-l,a.offset>u){if((u=a.offset-u)>a.whave&&a.sane){t.msg="invalid distance too far back",a.mode=30;break}u>a.wnext?(u-=a.wnext,c=a.wsize-u):c=a.wnext-u,u>a.length&&(u=a.length),b=a.window}else b=n,c=s-a.offset,u=a.length;for(l<u&&(u=l),l-=u,a.length-=u;n[s++]=b[c++],--u;);0===a.length&&(a.mode=21);break;case 26:if(0===l)break t;n[s++]=a.length,l--,a.mode=21;break;case 27:if(a.wrap){for(;d<32;){if(0===o)break t;o--,h|=i[r++]<<d,d+=8}if(_-=l,t.total_out+=_,a.total+=_,_&&(t.adler=a.check=a.flags?C(a.check,n,_,s-_):R(a.check,n,_,s-_)),_=l,(a.flags?h:L(h))!==a.check){t.msg="incorrect data check",a.mode=30;break}d=h=0}a.mode=28;case 28:if(a.wrap&&a.flags){for(;d<32;){if(0===o)break t;o--,h+=i[r++]<<d,d+=8}if(h!==(4294967295&a.total)){t.msg="incorrect length check",a.mode=30;break}d=h=0}a.mode=29;case 29:x=1;break t;case 30:x=-3;break t;case 31:return-4;case 32:default:return T}return t.next_out=s,t.avail_out=l,t.next_in=r,t.avail_in=o,a.hold=h,a.bits=d,(a.wsize||_!==t.avail_out&&a.mode<30&&(a.mode<27||4!==e))&&j(t,t.output,t.next_out,_-t.avail_out)?(a.mode=31,-4):(f-=t.avail_in,_-=t.avail_out,t.total_in+=f,t.total_out+=_,a.total+=_,a.wrap&&_&&(t.adler=a.check=a.flags?C(a.check,n,_,t.next_out-_):R(a.check,n,_,t.next_out-_)),t.data_type=a.bits+(a.last?64:0)+(12===a.mode?128:0)+(20===a.mode||15===a.mode?256:0),(0===f&&0===_||4===e)&&x===U&&(x=-5),x)},a.inflateEnd=function(t){if(!t||!t.state)return T;var e=t.state;return e.window&&(e.window=null),t.state=null,U},a.inflateGetHeader=function(t,e){var a;return t&&t.state?0==(2&(a=t.state).wrap)?T:((a.head=e).done=!1,U):T},a.inflateSetDictionary=function(t,e){var a,i=e.length;return t&&t.state?0!==(a=t.state).wrap&&11!==a.mode?T:11===a.mode&&R(1,e,i,0)!==a.check?-3:j(t,e,i,i)?(a.mode=31,-4):(a.havedict=1,U):T},a.inflateInfo="pako inflate (from Nodeca project)"},{"../utils/common":3,"./adler32":5,"./crc32":7,"./inffast":10,"./inftrees":12}],12:[function(t,e,a){"use strict";var D=t("../utils/common"),I=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258,0,0],U=[16,16,16,16,16,16,16,16,17,17,17,17,18,18,18,18,19,19,19,19,20,20,20,20,21,21,21,21,16,72,78],T=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577,0,0],F=[16,16,16,16,17,17,18,18,19,19,20,20,21,21,22,22,23,23,24,24,25,25,26,26,27,27,28,28,29,29,64,64];e.exports=function(t,e,a,i,n,r,s,o){var l,h,d,f,_,u,c,b,g,m=o.bits,w=0,p=0,v=0,k=0,y=0,x=0,z=0,B=0,S=0,E=0,A=null,Z=0,R=new D.Buf16(16),C=new D.Buf16(16),N=null,O=0;for(w=0;w<=15;w++)R[w]=0;for(p=0;p<i;p++)R[e[a+p]]++;for(y=m,k=15;1<=k&&0===R[k];k--);if(k<y&&(y=k),0===k)return n[r++]=20971520,n[r++]=20971520,o.bits=1,0;for(v=1;v<k&&0===R[v];v++);for(y<v&&(y=v),w=B=1;w<=15;w++)if(B<<=1,(B-=R[w])<0)return-1;if(0<B&&(0===t||1!==k))return-1;for(C[1]=0,w=1;w<15;w++)C[w+1]=C[w]+R[w];for(p=0;p<i;p++)0!==e[a+p]&&(s[C[e[a+p]]++]=p);if(0===t?(A=N=s,u=19):1===t?(A=I,Z-=257,N=U,O-=257,u=256):(A=T,N=F,u=-1),w=v,_=r,z=p=E=0,d=-1,f=(S=1<<(x=y))-1,1===t&&852<S||2===t&&592<S)return 1;for(;;){for(c=w-z,s[p]<u?(b=0,g=s[p]):s[p]>u?(b=N[O+s[p]],g=A[Z+s[p]]):(b=96,g=0),l=1<<w-z,v=h=1<<x;n[_+(E>>z)+(h-=l)]=c<<24|b<<16|g|0,0!==h;);for(l=1<<w-1;E&l;)l>>=1;if(0!==l?(E&=l-1,E+=l):E=0,p++,0==--R[w]){if(w===k)break;w=e[a+s[p]]}if(y<w&&(E&f)!==d){for(0===z&&(z=y),_+=v,B=1<<(x=w-z);x+z<k&&!((B-=R[x+z])<=0);)x++,B<<=1;if(S+=1<<x,1===t&&852<S||2===t&&592<S)return 1;n[d=E&f]=y<<24|x<<16|_-r|0}}return 0!==E&&(n[_+E]=w-z<<24|64<<16|0),o.bits=y,0}},{"../utils/common":3}],13:[function(t,e,a){"use strict";e.exports={2:"need dictionary",1:"stream end",0:"","-1":"file error","-2":"stream error","-3":"data error","-4":"insufficient memory","-5":"buffer error","-6":"incompatible version"}},{}],14:[function(t,e,a){"use strict";var l=t("../utils/common"),o=0,h=1;function i(t){for(var e=t.length;0<=--e;)t[e]=0}var d=0,s=29,f=256,_=f+1+s,u=30,c=19,g=2*_+1,m=15,n=16,b=7,w=256,p=16,v=17,k=18,y=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],x=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13],z=[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,3,7],B=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15],S=new Array(2*(_+2));i(S);var E=new Array(2*u);i(E);var A=new Array(512);i(A);var Z=new Array(256);i(Z);var R=new Array(s);i(R);var C,N,O,D=new Array(u);function I(t,e,a,i,n){this.static_tree=t,this.extra_bits=e,this.extra_base=a,this.elems=i,this.max_length=n,this.has_stree=t&&t.length}function r(t,e){this.dyn_tree=t,this.max_code=0,this.stat_desc=e}function U(t){return t<256?A[t]:A[256+(t>>>7)]}function T(t,e){t.pending_buf[t.pending++]=255&e,t.pending_buf[t.pending++]=e>>>8&255}function F(t,e,a){t.bi_valid>n-a?(t.bi_buf|=e<<t.bi_valid&65535,T(t,t.bi_buf),t.bi_buf=e>>n-t.bi_valid,t.bi_valid+=a-n):(t.bi_buf|=e<<t.bi_valid&65535,t.bi_valid+=a)}function L(t,e,a){F(t,a[2*e],a[2*e+1])}function H(t,e){for(var a=0;a|=1&t,t>>>=1,a<<=1,0<--e;);return a>>>1}function j(t,e,a){var i,n,r=new Array(m+1),s=0;for(i=1;i<=m;i++)r[i]=s=s+a[i-1]<<1;for(n=0;n<=e;n++){var o=t[2*n+1];0!==o&&(t[2*n]=H(r[o]++,o))}}function K(t){var e;for(e=0;e<_;e++)t.dyn_ltree[2*e]=0;for(e=0;e<u;e++)t.dyn_dtree[2*e]=0;for(e=0;e<c;e++)t.bl_tree[2*e]=0;t.dyn_ltree[2*w]=1,t.opt_len=t.static_len=0,t.last_lit=t.matches=0}function M(t){8<t.bi_valid?T(t,t.bi_buf):0<t.bi_valid&&(t.pending_buf[t.pending++]=t.bi_buf),t.bi_buf=0,t.bi_valid=0}function P(t,e,a,i){var n=2*e,r=2*a;return t[n]<t[r]||t[n]===t[r]&&i[e]<=i[a]}function Y(t,e,a){for(var i=t.heap[a],n=a<<1;n<=t.heap_len&&(n<t.heap_len&&P(e,t.heap[n+1],t.heap[n],t.depth)&&n++,!P(e,i,t.heap[n],t.depth));)t.heap[a]=t.heap[n],a=n,n<<=1;t.heap[a]=i}function q(t,e,a){var i,n,r,s,o=0;if(0!==t.last_lit)for(;i=t.pending_buf[t.d_buf+2*o]<<8|t.pending_buf[t.d_buf+2*o+1],n=t.pending_buf[t.l_buf+o],o++,0===i?L(t,n,e):(L(t,(r=Z[n])+f+1,e),0!==(s=y[r])&&F(t,n-=R[r],s),L(t,r=U(--i),a),0!==(s=x[r])&&F(t,i-=D[r],s)),o<t.last_lit;);L(t,w,e)}function G(t,e){var a,i,n,r=e.dyn_tree,s=e.stat_desc.static_tree,o=e.stat_desc.has_stree,l=e.stat_desc.elems,h=-1;for(t.heap_len=0,t.heap_max=g,a=0;a<l;a++)0!==r[2*a]?(t.heap[++t.heap_len]=h=a,t.depth[a]=0):r[2*a+1]=0;for(;t.heap_len<2;)r[2*(n=t.heap[++t.heap_len]=h<2?++h:0)]=1,t.depth[n]=0,t.opt_len--,o&&(t.static_len-=s[2*n+1]);for(e.max_code=h,a=t.heap_len>>1;1<=a;a--)Y(t,r,a);for(n=l;a=t.heap[1],t.heap[1]=t.heap[t.heap_len--],Y(t,r,1),i=t.heap[1],t.heap[--t.heap_max]=a,t.heap[--t.heap_max]=i,r[2*n]=r[2*a]+r[2*i],t.depth[n]=(t.depth[a]>=t.depth[i]?t.depth[a]:t.depth[i])+1,r[2*a+1]=r[2*i+1]=n,t.heap[1]=n++,Y(t,r,1),2<=t.heap_len;);t.heap[--t.heap_max]=t.heap[1],function(t,e){var a,i,n,r,s,o,l=e.dyn_tree,h=e.max_code,d=e.stat_desc.static_tree,f=e.stat_desc.has_stree,_=e.stat_desc.extra_bits,u=e.stat_desc.extra_base,c=e.stat_desc.max_length,b=0;for(r=0;r<=m;r++)t.bl_count[r]=0;for(l[2*t.heap[t.heap_max]+1]=0,a=t.heap_max+1;a<g;a++)c<(r=l[2*l[2*(i=t.heap[a])+1]+1]+1)&&(r=c,b++),l[2*i+1]=r,h<i||(t.bl_count[r]++,s=0,u<=i&&(s=_[i-u]),o=l[2*i],t.opt_len+=o*(r+s),f&&(t.static_len+=o*(d[2*i+1]+s)));if(0!==b){do{for(r=c-1;0===t.bl_count[r];)r--;t.bl_count[r]--,t.bl_count[r+1]+=2,t.bl_count[c]--,b-=2}while(0<b);for(r=c;0!==r;r--)for(i=t.bl_count[r];0!==i;)h<(n=t.heap[--a])||(l[2*n+1]!==r&&(t.opt_len+=(r-l[2*n+1])*l[2*n],l[2*n+1]=r),i--)}}(t,e),j(r,h,t.bl_count)}function X(t,e,a){var i,n,r=-1,s=e[1],o=0,l=7,h=4;for(0===s&&(l=138,h=3),e[2*(a+1)+1]=65535,i=0;i<=a;i++)n=s,s=e[2*(i+1)+1],++o<l&&n===s||(o<h?t.bl_tree[2*n]+=o:0!==n?(n!==r&&t.bl_tree[2*n]++,t.bl_tree[2*p]++):o<=10?t.bl_tree[2*v]++:t.bl_tree[2*k]++,r=n,(o=0)===s?(l=138,h=3):n===s?(l=6,h=3):(l=7,h=4))}function W(t,e,a){var i,n,r=-1,s=e[1],o=0,l=7,h=4;for(0===s&&(l=138,h=3),i=0;i<=a;i++)if(n=s,s=e[2*(i+1)+1],!(++o<l&&n===s)){if(o<h)for(;L(t,n,t.bl_tree),0!=--o;);else 0!==n?(n!==r&&(L(t,n,t.bl_tree),o--),L(t,p,t.bl_tree),F(t,o-3,2)):o<=10?(L(t,v,t.bl_tree),F(t,o-3,3)):(L(t,k,t.bl_tree),F(t,o-11,7));r=n,(o=0)===s?(l=138,h=3):n===s?(l=6,h=3):(l=7,h=4)}}i(D);var J=!1;function Q(t,e,a,i){var n,r,s,o;F(t,(d<<1)+(i?1:0),3),r=e,s=a,o=!0,M(n=t),o&&(T(n,s),T(n,~s)),l.arraySet(n.pending_buf,n.window,r,s,n.pending),n.pending+=s}a._tr_init=function(t){J||(function(){var t,e,a,i,n,r=new Array(m+1);for(i=a=0;i<s-1;i++)for(R[i]=a,t=0;t<1<<y[i];t++)Z[a++]=i;for(Z[a-1]=i,i=n=0;i<16;i++)for(D[i]=n,t=0;t<1<<x[i];t++)A[n++]=i;for(n>>=7;i<u;i++)for(D[i]=n<<7,t=0;t<1<<x[i]-7;t++)A[256+n++]=i;for(e=0;e<=m;e++)r[e]=0;for(t=0;t<=143;)S[2*t+1]=8,t++,r[8]++;for(;t<=255;)S[2*t+1]=9,t++,r[9]++;for(;t<=279;)S[2*t+1]=7,t++,r[7]++;for(;t<=287;)S[2*t+1]=8,t++,r[8]++;for(j(S,_+1,r),t=0;t<u;t++)E[2*t+1]=5,E[2*t]=H(t,5);C=new I(S,y,f+1,_,m),N=new I(E,x,0,u,m),O=new I(new Array(0),z,0,c,b)}(),J=!0),t.l_desc=new r(t.dyn_ltree,C),t.d_desc=new r(t.dyn_dtree,N),t.bl_desc=new r(t.bl_tree,O),t.bi_buf=0,t.bi_valid=0,K(t)},a._tr_stored_block=Q,a._tr_flush_block=function(t,e,a,i){var n,r,s=0;0<t.level?(2===t.strm.data_type&&(t.strm.data_type=function(t){var e,a=4093624447;for(e=0;e<=31;e++,a>>>=1)if(1&a&&0!==t.dyn_ltree[2*e])return o;if(0!==t.dyn_ltree[18]||0!==t.dyn_ltree[20]||0!==t.dyn_ltree[26])return h;for(e=32;e<f;e++)if(0!==t.dyn_ltree[2*e])return h;return o}(t)),G(t,t.l_desc),G(t,t.d_desc),s=function(t){var e;for(X(t,t.dyn_ltree,t.l_desc.max_code),X(t,t.dyn_dtree,t.d_desc.max_code),G(t,t.bl_desc),e=c-1;3<=e&&0===t.bl_tree[2*B[e]+1];e--);return t.opt_len+=3*(e+1)+5+5+4,e}(t),n=t.opt_len+3+7>>>3,(r=t.static_len+3+7>>>3)<=n&&(n=r)):n=r=a+5,a+4<=n&&-1!==e?Q(t,e,a,i):4===t.strategy||r===n?(F(t,2+(i?1:0),3),q(t,S,E)):(F(t,4+(i?1:0),3),function(t,e,a,i){var n;for(F(t,e-257,5),F(t,a-1,5),F(t,i-4,4),n=0;n<i;n++)F(t,t.bl_tree[2*B[n]+1],3);W(t,t.dyn_ltree,e-1),W(t,t.dyn_dtree,a-1)}(t,t.l_desc.max_code+1,t.d_desc.max_code+1,s+1),q(t,t.dyn_ltree,t.dyn_dtree)),K(t),i&&M(t)},a._tr_tally=function(t,e,a){return t.pending_buf[t.d_buf+2*t.last_lit]=e>>>8&255,t.pending_buf[t.d_buf+2*t.last_lit+1]=255&e,t.pending_buf[t.l_buf+t.last_lit]=255&a,t.last_lit++,0===e?t.dyn_ltree[2*a]++:(t.matches++,e--,t.dyn_ltree[2*(Z[a]+f+1)]++,t.dyn_dtree[2*U(e)]++),t.last_lit===t.lit_bufsize-1},a._tr_align=function(t){var e;F(t,2,3),L(t,w,S),16===(e=t).bi_valid?(T(e,e.bi_buf),e.bi_buf=0,e.bi_valid=0):8<=e.bi_valid&&(e.pending_buf[e.pending++]=255&e.bi_buf,e.bi_buf>>=8,e.bi_valid-=8)}},{"../utils/common":3}],15:[function(t,e,a){"use strict";e.exports=function(){this.input=null,this.next_in=0,this.avail_in=0,this.total_in=0,this.output=null,this.next_out=0,this.avail_out=0,this.total_out=0,this.msg="",this.state=null,this.data_type=2,this.adler=0}},{}],"/":[function(t,e,a){"use strict";var i={};(0,t("./lib/utils/common").assign)(i,t("./lib/deflate"),t("./lib/inflate"),t("./lib/zlib/constants")),e.exports=i},{"./lib/deflate":1,"./lib/inflate":2,"./lib/utils/common":3,"./lib/zlib/constants":6}]},{},[])("/")});

return module.exports;
  })({exports:{}});
  modules["./state/memory"] = (function (module) {
'use strict';

const tellers = ['risto', 'marketta', 'aune', 'kaarin'];
const personal = line => line.kind === 'original' || line.kind === 'retold';
const count = lines => lines.filter(personal).length;
const claims = lines => lines.filter(personal).slice(0, 3).map(line => line.slot);
const usable = line => personal(line) && !line.holder;

function check(condition) {
  if (!condition) throw new Error('Unavailable memory action');
}

function initial(words) {
  check(words.length === 9 && words.every(word => typeof word === 'string' && word.trim()));
  return words.concat(null).map((text, i) => ({
    slot: i + 1, kind: text ? 'original' : 'empty', text, holder: null,
    custom: null, equipped: false, recovered: false, retelling: null, acquired: null
  }));
}

// Slots never move. Wording and the spent recovery right survive a loan.
function change(lines, slot, action) {
  const line = lines[slot - 1];
  check(line && line.slot === slot);
  let patch;
  const evict = { custom: null, equipped: false };
  switch (action.type) {
    case 'lend':
      check(usable(line) && action.holder && lines.filter(l => l.holder).length < 2);
      patch = { holder: action.holder };
      break;
    case 'return':
      check(line.holder && (action.promiseKept || action.peacefulDeparture));
      patch = Object.assign({ holder: null }, evict);
      break;
    case 'claim':
    case 'loss':
      check(personal(line) && (action.type !== 'claim' || claims(lines).includes(slot)));
      patch = { holder: null, text: null, kind: 'empty' };
      break;
    case 'teach':
      check((line.holder || line.kind === 'empty') && action.custom &&
        !lines.some(l => l.custom === action.custom));
      patch = { custom: action.custom, equipped: false };
      break;
    case 'equip':
      check(action.shelter && line.custom && (line.equipped || lines.filter(l => l.equipped).length < 3));
      patch = { equipped: !line.equipped };
      break;
    case 'recover':
      check(line.kind === 'empty' && !line.recovered && action.text && action.available);
      check(slot === 10 ? action.leaf && action.beforeFire && action.fromEaster :
        slot <= 4 && action.teller === tellers[slot - 1] && (action.openChapterEight || action.rebuilding));
      patch = Object.assign({ kind: slot === 10 ? 'original' : 'retold', text: action.text,
        retelling: slot === 10 ? null : action.text, recovered: true }, evict);
      break;
    case 'stranger': {
      const owned = lines.filter(usable);
      const vacant = lines.filter(l => l.slot !== 10 && l.kind === 'empty');
      const oldest = lines.filter(l => l.kind === 'stranger').sort((a, b) => a.acquired - b.acquired)[0];
      check(owned.length ? owned.includes(line) : vacant.length ? vacant.includes(line) :
        line === oldest || line.holder);
      check(action.text && Number.isSafeInteger(action.event) && action.event >= 0);
      patch = Object.assign({ kind: 'stranger', holder: null, text: action.text, acquired: action.event }, evict);
      break;
    }
    default: throw new Error('Unknown memory action');
  }
  return lines.map(l => l === line ? Object.assign({}, line, patch) : l);
}

function departure(lines, holder, peaceful) {
  check(holder);
  return lines.reduce((result, line) => line.holder !== holder ? result :
    change(result, line.slot, peaceful ? { type: 'return', peacefulDeparture: true } : { type: 'loss' }), lines);
}

module.exports = { initial, change, count, claims, usable, departure };

return module.exports;
  })({exports:{}});
  modules["./state/cold"] = (function (module) {
'use strict';

const memory = require("./state/memory");
const parts = ['feet', 'hands', 'face', 'tongue', 'heart'];
const heat = { press: 1, hearthside: 2, sauna: 1, offering: 2, bench: 1, transfer: 1 };

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function validate(frozen) {
  check(Array.isArray(frozen) && new Set(frozen).size === frozen.length &&
    frozen.every(part => parts.includes(part)), 'Invalid body');
}

function thaw(frozen, capacity, targets) {
  validate(frozen);
  const count = Math.min(capacity, frozen.length);
  const selected = targets === undefined && (count === frozen.length || !count) ? frozen.slice(0, count) : targets;
  check(Number.isInteger(capacity) && capacity >= 0 && Array.isArray(selected) &&
    selected.length === count && new Set(selected).size === count &&
    selected.every(part => frozen.includes(part)), 'Invalid thaw selection');
  return {
    selected: selected.slice(), overflow: capacity - count,
    frozen: frozen.filter(part => !selected.includes(part))
  };
}

function freeze(body, part, adult, terminal) {
  validate(body.frozen);
  check(!body.reach && !body.frozen.includes('heart') && parts.includes(part) &&
    !body.frozen.includes(part), 'Unavailable part');
  const heart = part === 'heart';
  check(!heart || body.frozen.length === 4, 'Heart must freeze last');
  return Object.assign({}, body, {
    frozen: body.frozen.concat(part), reach: heart && !terminal ? { adult: adult || null } : null
  });
}

function reserveDusk(body, part) {
  check(!body.pendingFreeze, 'Freeze already promised');
  freeze(body, part);
  return Object.assign({}, body, { pendingFreeze: part });
}

function dusk(body, part, adult) {
  return Object.assign(freeze(body, body.pendingFreeze || part, adult), { pendingFreeze: null });
}

function living(adult) {
  check(adult && adult.id && adult.adult === true && adult.alive === true, 'Living adult required');
}

// Pure heat and injury projection. Scene-specific invitations, availability and
// appointments are checked before the caller offers the draw.
function take(body, method, adults, targets, informed) {
  check(!body.reach && !body.frozen.includes('heart'), 'Resolve Reach first');
  check(Object.prototype.hasOwnProperty.call(heat, method), 'Unknown method');
  const free = method === 'offering' || method === 'transfer';
  check(Array.isArray(adults) && (method === 'sauna' ? adults.length > 0 :
    adults.length === (free ? 0 : 1)), 'Wrong source count');
  adults.forEach(living);
  check(new Set(adults.map(a => a.id)).size === adults.length, 'Duplicate source');
  check(method !== 'press' || !adults[0].steel, 'Steel prevents the Press');
  const capacity = method === 'hearthside' && informed ? 3 : heat[method];
  const gain = thaw(body.frozen, capacity, targets);
  return Object.assign(gain, {
    body: Object.assign({}, body, { frozen: gain.frozen }),
    injuries: adults.map(a => ({ person: a.id, halves: method === 'sauna' ? 1 : 2 }))
  });
}

// The victim's fate and the exact displaced line form one projection.
function drain(body, victim, outcome, lines, slot, text, event) {
  living(victim);
  check(outcome === 'death' || outcome === 'soul_lost', 'Declare the cost of Draining');
  check(!body.reach && !body.frozen.includes('heart'), 'Resolve Reach first');
  const gain = thaw(body.frozen, body.frozen.length);
  const next = memory.change(lines, slot, { type: 'stranger', event, text });
  return {
    body: Object.assign({}, body, { frozen: gain.frozen }), selected: gain.selected,
    person: victim.id, lethal: outcome === 'death', soulLost: outcome === 'soul_lost',
    displaced: lines[slot - 1], lines: next
  };
}

function reach(body, nearest, other) {
  living(nearest);
  check(body.reach && (!body.reach.adult || body.reach.adult === nearest.id) &&
    body.frozen.length === 5, 'Wrong Reach');
  const gain = thaw(body.frozen, 2, ['heart', other]);
  return {
    body: Object.assign({}, body, { frozen: gain.frozen, reach: null }),
    person: nearest.id, halves: 2, missedShift: true, barredNights: 2
  };
}

function condition(halves) {
  check(Number.isSafeInteger(halves) && halves >= 0, 'Invalid harm');
  return ['warm', 'chilled', 'ailing', 'failing', 'dead'][Math.min(4, Math.floor(halves / 2))];
}

function give(body, part, patient, adult) {
  living(patient);
  check(condition(patient.halves) !== 'dead' && Number.isInteger(patient.warmth) &&
    patient.warmth >= 0 && patient.warmth <= patient.halves, 'Invalid patient');
  const repaired = Math.min(2, patient.warmth);
  return {
    body: freeze(body, part, adult), repaired,
    patient: Object.assign({}, patient, { warmth: patient.warmth - repaired, halves: patient.halves - repaired })
  };
}

function transfer(giver, receiver, part, target, adult) {
  check(giver.id && receiver.id && giver.id !== receiver.id, 'Two walkers required');
  const gain = take(receiver, 'transfer', [], [target]);
  return {
    giver: freeze(giver, part, adult), receiver: gain.body,
    debt: { creditor: giver.id, debtor: receiver.id, parts: 1 }
  };
}

module.exports = { thaw, freeze, reserveDusk, dusk, take, drain, reach, condition, give, transfer };

return module.exports;
  })({exports:{}});
  modules["./state/decision"] = (function (module) {
'use strict';

const cold = require("./state/cold");

function resolveHost(state) {
  const order = [state.keeper].concat(state.adults, state.neighbour);
  return order.find(id => state.available.includes(id)) || null;
}

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function canonical(value) {
  return JSON.stringify(value, (key, item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return item;
    const sorted = Object.create(null);
    Object.keys(item).sort().forEach(name => { sorted[name] = item[name]; });
    return sorted;
  });
}

function createDecision(input) {
  const { scene, strings, dilemmas } = input;
  const start = JSON.parse(JSON.stringify(input.state));
  const host = resolveHost(start);
  check(host && start.host === host && scene.requires.every(rule => {
    if (rule.flag) return start[rule.flag] === rule.eq;
    if (rule.host) return host === rule.host;
    return rule.home === start.home;
  }), 'Ineligible host for this scene');
  check(start.scene === scene.id && start.act === scene.act && start.chapter === scene.chapter &&
    start.night === 8 && scene.nightTypes.includes(start.phase) && start.node === scene.start,
  'Wrong scene occurrence');
  start.host = host;
  const occurrence = [start.fixture, start.chapter, start.night, start.phase, start.scene].join('/');
  const table = dilemmas.find(row => row.id === scene.dilemma);
  const prefix = 'str.' + scene.id + '.';
  let pending = null;

  function choices(state) {
    const node = scene.nodes[state.node];
    if (node.end) return [];
    const source = node.choicesFrom ? scene.nodes[node.choicesFrom] : node;
    check(node.speaker === state.host && source.speaker === state.host &&
      state.host === resolveHost(state), 'Ineligible speaker');
    return source.choices.filter(choice => {
      if (choice.once && state.once.includes(choice.id)) return false;
      return (choice.requires || []).every(rule => rule.frozen ?
        state.frozen.includes(rule.frozen) === rule.eq : state[rule.line] === rule.state);
    });
  }
  choices(start);

  // The only transition, also used to reconstruct a checkpoint from the fixture.
  function project(state, id, targets) {
    const choice = choices(state).find(item => item.id === id);
    check(choice && !state.choice && state.revision === state.events.length, 'Unavailable choice');
    const option = id.slice(2);
    const event = 'd02_' + option;
    const thaw = choice.effects.find(effect => effect.thaw);
    const capacity = thaw ? thaw.thaw.count : 0;
    if (targets === undefined && capacity && state.frozen.length > capacity) {
      return { option, capacity, candidates: state.frozen.slice() };
    }
    const gain = cold.thaw(state.frozen, capacity, targets);

    const next = Object.assign({}, state, {
      revision: state.revision + 1,
      events: state.events.concat(event),
      node: choice.next
    });
    if (choice.once) next.once = state.once.concat(id);
    for (const effect of choice.effects) {
      if (effect.thaw) {
        next.frozen = gain.frozen;
      } else if (effect.incident) {
        next.incidents = state.incidents.concat(Object.assign({}, effect.incident));
      } else if (effect.supply) {
        next.elinRye += effect.supply.count;
      } else if (effect.record) {
        check(state.familyRye === 1 && effect.record.dilemma === table.id &&
          effect.record.option === option, 'Invalid reservation');
        next.familyRye -= 1;
        next.choice = option;
        Object.assign(next, table.options[option]);
        next.pending = table.echoes.map(echo => echo.id);
      } else {
        throw new Error('Undeclared effect');
      }
    }
    return { next, option, selected: gain.selected, overflow: gain.overflow };
  }

  // Closed H.2 state: even a schema-valid combination must be reachable exactly.
  function restore(snapshot) {
    check(snapshot && Array.isArray(snapshot.events) && snapshot.events.length <= 2 &&
      snapshot.revision === snapshot.events.length, 'Invalid revision');
    let expected = JSON.parse(JSON.stringify(start));
    for (const event of snapshot.events) {
      const id = 'c_' + event.slice(4);
      const targets = id === 'c_accept' ?
        expected.frozen.filter(part => !snapshot.frozen.includes(part)) : [];
      expected = project(expected, id, targets).next;
    }
    check(canonical(snapshot) === canonical(expected), 'Unreachable checkpoint');
    return expected;
  }

  function cancel() {
    pending = null;
  }

  function preview(state, id, targets) {
    cancel();
    const result = project(restore(state), id, targets);
    if (result.candidates) {
      return { choiceId: id, candidates: result.candidates, capacity: result.capacity,
        price: strings[prefix + 'price_' + result.option] };
    }
    const action = Object.freeze({
      revision: state.revision, occurrence, choiceId: id,
      selected: Object.freeze(result.selected), overflow: result.overflow,
      price: strings[prefix + 'price_' + result.option],
      confirm: strings[prefix + 'confirm_' + result.option]
    });
    pending = { action, source: canonical(state), result: canonical(result.next) };
    return action;
  }

  function commit(state, action) {
    if (!pending || action !== pending.action) return state;
    const proposal = pending;
    cancel();
    if (action.revision !== state.revision || action.occurrence !== occurrence ||
        canonical(state) !== proposal.source) return state;
    const result = project(state, action.choiceId, action.selected);
    if (canonical(result.next) !== proposal.result) return state;
    return restore(result.next);
  }

  return { start: () => restore(start), choices, preview, cancel, commit, restore };
}

module.exports = { createDecision, resolveHost, canonical };

return module.exports;
  })({exports:{}});
  modules["./state/storage"] = (function (module) {
'use strict';

const prefix = 'night-parish.d2.v1.';
const marker = prefix + 'commit';
const owner = prefix + 'owner';
const patience = 3000;
const slot = generation => prefix + (generation % 2 ? 'a' : 'b');

// A request is [key] for a read, [key, bytes] for a write, or [key, null] to delete. Run the same
// protocol synchronously in localStorage and in one live IndexedDB transaction.
function localBackend(storage) {
  return async function run(mode, requests) {
    let step = requests.next();
    while (!step.done) {
      const [key, bytes] = step.value;
      const result = bytes === undefined ? storage.getItem(key) :
        bytes === null ? storage.removeItem(key) : storage.setItem(key, bytes);
      step = requests.next(result);
    }
    return step.value;
  };
}

// Safari can leave an IndexedDB request unanswered. Never wait on it forever.
function within(work, cancel) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (cancel) cancel();
      reject(new Error('Save storage did not answer'));
    }, patience);
    const settle = finish => value => {
      clearTimeout(timer);
      finish(value);
    };
    work.then(settle(resolve), settle(reject));
  });
}

function transaction(db, mode, requests) {
  const tx = db.transaction('autosave', mode);
  let stopped = false;
  function abort() {
    stopped = true;
    try { tx.abort(); } catch (error) {
      // A finished transaction can have a completion event still queued.
    }
  }
  return within(new Promise((finish, fail) => {
    const store = tx.objectStore('autosave');
    let result;
    tx.oncomplete = () => finish(result);
    tx.onabort = () => fail(tx.error || new Error('Save interrupted'));
    // Keep requests in onsuccess callbacks for older Safari.
    function advance(value) {
      if (stopped) return;
      try {
        const step = requests.next(value);
        if (step.done) {
          result = step.value;
          return;
        }
        const [key, bytes] = step.value;
        const request = bytes === undefined ? store.get(key) :
          bytes === null ? store.delete(key) : store.put(bytes, key);
        request.onsuccess = () => advance(request.result);
      } catch (error) {
        fail(error);
        abort();
      }
    }
    advance();
  }), abort);
}

function indexedBackend(factory) {
  return within(new Promise((resolve, reject) => {
    const open = factory.open('night-parish-d2', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('autosave');
    open.onerror = () => reject(open.error);
    open.onblocked = () => reject(new Error('Save database blocked'));
    open.onsuccess = () => {
      const db = open.result;
      db.onversionchange = () => db.close();
      resolve((mode, requests) => transaction(db, mode, requests));
    };
  }));
}

function createStorage(run, restore, canonical) {
  function decode(bytes) {
    const parsed = JSON.parse(bytes);
    if (canonical(parsed) !== bytes) throw new Error('Invalid save encoding');
    return parsed;
  }

  function unpack(bytes, generation) {
    const record = decode(bytes);
    const state = restore(record.state);
    if (bytes !== canonical({ generation, state })) throw new Error('Invalid generation');
    return { generation, state };
  }

  function* committed(bytes) {
    if (bytes === null || bytes === undefined) return null;
    const { active, previous } = decode(bytes);
    if (!Number.isSafeInteger(active) || active < 1 || !Number.isSafeInteger(previous) ||
        previous < 0 || previous >= active || (previous && slot(previous) === slot(active)) ||
        canonical({ active, previous }) !== bytes) throw new Error('Invalid commit marker');
    for (const generation of [active, previous]) {
      if (!generation) break;
      const candidate = yield [slot(generation)];
      try {
        return Object.assign(unpack(candidate, generation), { marker: bytes });
      } catch (error) {
        // Only a generation named by the last published marker may be used.
      }
    }
    throw new Error('No complete generation');
  }

  function* read() {
    const published = yield [marker];
    try {
      const record = yield* committed(published);
      if (record) return record;
    } catch (error) {
      // No published generation is usable. Never promote an orphan.
    }
    const snapshot = [published, yield [slot(1)], yield [slot(2)]];
    if (snapshot.every(bytes => bytes == null)) return null;
    const failure = new Error('No committed fixture generation');
    failure.corrupt = true;
    failure.snapshot = snapshot;
    failure.readable = snapshot.slice(1).some((bytes, i) => {
      if (bytes == null) return false;
      try {
        const generation = decode(bytes).generation;
        if (!Number.isSafeInteger(generation) || generation < 1 || slot(generation) !== slot(i + 1)) return false;
        unpack(bytes, generation);
        return true;
      } catch (error) {
        return false;
      }
    });
    throw failure;
  }

  function* reset(initial, reviewed) {
    // Recheck inside the write transaction. Readable orphans require explicit
    // review of these exact bytes, including the damaged commit marker.
    let damage;
    try {
      yield* read();
    } catch (error) {
      if (!error.corrupt) throw error;
      damage = error;
    }
    if (!damage || (reviewed ? canonical(reviewed) !== canonical(damage.snapshot) : damage.readable)) {
      throw new Error('Reset no longer allowed');
    }
    if (initial.revision !== 0) throw new Error('Expected initial fixture');
    yield [slot(1), null];
    yield [slot(2), null];
    yield [marker, null];
    return yield* write(initial, null);
  }

  function* write(state, expected, replacement) {
    const current = yield* read();
    if (canonical(current) !== canonical(expected)) throw new Error('Stale save writer');
    const previous = current ? current.generation : 0;
    if (!replacement && current && (state.revision !== current.state.revision + 1 ||
        !current.state.events.every((id, i) => state.events[i] === id))) {
      throw new Error('Stale story revision');
    }
    // Skip the failed ID when recovering a damaged active generation.
    const latest = current ? decode(current.marker).active : 0;
    const generation = latest === previous ? previous + 1 : latest + 2;
    if (!Number.isSafeInteger(generation)) throw new Error('Invalid generation');
    const key = slot(generation);
    const bytes = canonical({ generation, state });
    yield [key, bytes];
    const verified = yield [key];
    if (verified !== bytes) throw new Error('Save read-back mismatch');
    const record = unpack(verified, generation);
    if (((yield [marker]) || null) !== (current && current.marker)) throw new Error('Stale save writer');
    record.marker = canonical({ active: generation, previous });
    yield [marker, record.marker];
    return record;
  }

  return {
    load: () => run('readonly', read()),
    reset: async (initial, reviewed) => run('readwrite', reset(restore(initial), reviewed)),
    replace: async (state, expected) => run('readwrite', write(restore(state), expected, true)),
    save: async (state, expected) => run('readwrite', write(restore(state), expected))
  };
}

// One backend owns the save for good. If its owner is unavailable, fail and let
// the caller play from memory. A second save elsewhere would hide the first.
async function openStorage(browser, restore, canonical) {
  const slotIn = run => createStorage(run, restore, canonical);
  // If the ownership store itself cannot be read, play in memory.
  const local = browser.localStorage;
  const hasLocalSave = () => [marker, slot(1), slot(2)].some(key => local.getItem(key) != null);
  const runLocal = localBackend(local);
  if (hasLocalSave()) return slotIn(runLocal);

  const probe = prefix + 'probe';
  let owned = !!local.getItem(owner);
  // Protect saves made before the owner note was reliable. On a fresh database
  // prove that a write commits before anything names IndexedDB as the owner.
  // A note left by a failed commit would lock the player out of saving.
  function* prove() {
    for (const key of [marker, slot(1), slot(2)]) {
      if ((yield [key]) != null) {
        owned = true;
        break;
      }
    }
    yield [probe, 'ok'];
  }
  function* claim() {
    let refused = null;
    if (hasLocalSave()) throw new Error('Local save appeared during startup');
    try {
      local.setItem(owner, 'indexeddb');
      if (local.getItem(owner) !== 'indexeddb') throw new Error('Save owner read-back mismatch');
    } catch (error) {
      refused = error;
    }
    yield [probe, null];
    return refused;
  }

  try {
    const run = await indexedBackend(browser.indexedDB);
    if (!owned) {
      await run('readwrite', prove());
      const refused = await run('readwrite', claim());
      if (refused) throw refused;
    }
    return slotIn(run);
  } catch (error) {
    if (owned || local.getItem(owner)) throw error;
    return slotIn(async (mode, requests) => {
      // Another tab may claim IndexedDB before our first fallback save.
      if (local.getItem(owner)) throw new Error('Save owner changed');
      return runLocal(mode, requests);
    });
  }
}

module.exports = { createStorage, localBackend, openStorage };

return module.exports;
  })({exports:{}});
  modules["./state/savecode"] = (function (module) {
'use strict';

const { canonical } = require("./state/decision");
const pako = require("./vendor/pako");
const maxCode = 1048576;
const maxJSON = 8388608;
const sectionSize = 1024;
const prefix = 'NP1.';
const header = { exportVersion: 1, schemaVersion: 1, indexVersion: 1, content: 'd2', episode: 'a1' };

function check(condition) {
  if (!condition) throw new Error('Invalid or unsupported save code');
}

function utf8(text) {
  return new TextEncoder().encode(text);
}

function base64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function unbase64(text) {
  check(typeof text === 'string' && /^[A-Za-z0-9_-]+$/.test(text));
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i);
  check(base64(bytes) === text);
  return bytes;
}

function checksum(envelope) {
  let crc = -1;
  for (const byte of utf8(canonical(envelope))) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return ((crc ^ -1) >>> 0).toString(16).padStart(8, '0');
}

function parse(bytes) {
  const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  const object = JSON.parse(text);
  check(text === canonical(object));
  return object;
}

function inflate(bytes) {
  const stream = new pako.Inflate({ windowBits: 15 });
  let size = 0;
  stream.onData = chunk => {
    size += chunk.length;
    check(size <= maxJSON);
    stream.chunks.push(chunk);
  };
  // Only a real Z_STREAM_END may finish the stream. Forcing a final flush
  // would also accept a truncated trailer with this version of pako.
  check(stream.push(bytes, false) && stream.ended && !stream.err && !stream.strm.avail_in);
  return stream.result;
}

function encode(state, generation) {
  check(Number.isSafeInteger(generation) && generation > 0);
  const bytes = utf8(canonical(state));
  check(bytes.length <= maxJSON);
  const envelope = Object.assign({}, header, { generation, payload: base64(pako.deflate(bytes)) });
  envelope.checksum = checksum(envelope);
  const code = prefix + base64(utf8(canonical(envelope)));
  check(code.length <= maxCode);
  const sections = [];
  const total = Math.ceil(code.length / sectionSize);
  for (let i = 0; i < total; i++) {
    sections.push(['NP1', generation, envelope.checksum, i + 1, total,
      code.slice(i * sectionSize, (i + 1) * sectionSize)].join('/'));
  }
  return { code, sections, long: code.length >= 8000 };
}

function assemble(text) {
  check(typeof text === 'string' && text.length <= maxCode * 3);
  const input = text.trim();
  if (input.startsWith(prefix)) return { code: input };
  const parts = new Map();
  let group;
  let length = 0;
  for (const line of input.split(/\s+/)) {
    const match = /^NP1\/([1-9]\d{0,15})\/([0-9a-f]{8})\/([1-9]\d{0,6})\/([1-9]\d{0,6})\/([\w.-]{1,1024})$/.exec(line);
    check(match);
    const index = Number(match[3]);
    const total = Number(match[4]);
    const piece = match[5];
    if (!group) group = { generation: Number(match[1]), checksum: match[2], total };
    check(group.generation === Number(match[1]) && group.checksum === match[2] &&
      group.total === total && index <= total && total <= maxCode);
    if (parts.has(index)) check(parts.get(index) === piece);
    else {
      length += piece.length;
      check(length <= maxCode);
      parts.set(index, piece);
    }
  }
  check(parts.size === group.total);
  const ordered = [];
  for (let i = 1; i <= group.total; i++) ordered.push(parts.get(i));
  return { code: ordered.join(''), group };
}

function decode(text, restore) {
  const { code, group } = assemble(text);
  check(code.length <= maxCode && code.startsWith(prefix));
  const envelope = parse(unbase64(code.slice(prefix.length)));
  const { generation, payload } = envelope;
  check(Number.isSafeInteger(generation) && generation > 0);
  const expected = Object.assign({}, header, { generation, payload });
  expected.checksum = checksum(expected);
  check(canonical(expected) === canonical(envelope));
  check(!group || (group.generation === generation && group.checksum === envelope.checksum));
  return { generation, state: restore(parse(inflate(unbase64(payload)))) };
}

module.exports = { encode, decode, checksum, maxCode, maxJSON };

return module.exports;
  })({exports:{}});
  modules["./ui/input"] = (function (module) {
'use strict';

function bindInput(root, activate, interrupt) {
  let press = null;
  let ignoreMouseUntil = 0;
  const control = target => target && root.contains(target) && target.tagName === 'BUTTON' &&
    !target.disabled ? target : null;
  const release = () => { press = null; };

  function reset() {
    release();
    interrupt();
  }

  function begin(point, kind) {
    const button = control(point.target);
    press = button && { button, kind, id: point.identifier, x: point.clientX, y: point.clientY };
  }

  function track(point, kind, finish) {
    if (!press || press.kind !== kind || point.identifier !== press.id) return;
    const dx = point.clientX - press.x;
    const dy = point.clientY - press.y;
    if (dx * dx + dy * dy > 64) return release();
    if (finish) {
      const button = press.button;
      release();
      if (control(document.elementFromPoint(point.clientX, point.clientY)) === button) {
        activate(button, point.clientY);
      }
    }
  }

  function suppressMouse() {
    ignoreMouseUntil = Date.now() + 800;
  }
  document.addEventListener('touchstart', event => {
    suppressMouse();
    if (event.touches.length !== 1) return reset();
    begin(event.touches[0], 'touch');
  }, { passive: true });
  document.addEventListener('touchmove', event => {
    if (event.touches.length === 1) track(event.touches[0], 'touch', false);
  }, { passive: true });
  document.addEventListener('touchend', event => {
    suppressMouse();
    if (press && press.kind === 'touch') {
      event.preventDefault();
      track(event.changedTouches[0], 'touch', true);
    }
  }, { passive: false });
  document.addEventListener('touchcancel', reset);
  document.addEventListener('mousedown', event => {
    if (event.button === 0 && Date.now() > ignoreMouseUntil) begin(event, 'mouse');
  });
  document.addEventListener('mousemove', event => track(event, 'mouse', false));
  document.addEventListener('mouseup', event => {
    if (event.button === 0) track(event, 'mouse', true);
  });
  // Touch and mouse finish on release. Consume their following click even
  // if the DOM changed. Keep virtual activation for assistive technology.
  root.addEventListener('click', event => {
    const button = control(event.target);
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.detail === 0 && Date.now() > ignoreMouseUntil) activate(button);
  }, true);
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape') return reset();
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const button = control(event.target);
    if (!button) return;
    event.preventDefault();
    if (!event.repeat) press = { kind: 'key', button, key: event.key };
  });
  document.addEventListener('keyup', event => {
    if (!press || press.kind !== 'key' || press.key !== event.key) return;
    const button = press.button;
    release();
    if (control(event.target) === button) activate(button);
  });
  // Scrolling takes over a finger or mouse press. A key press keeps its focused
  // control, and focus itself can scroll the page before the key comes up.
  document.addEventListener('scroll', () => {
    if (press && press.kind !== 'key') release();
  }, true);
  document.addEventListener('visibilitychange', reset);
  for (const name of ['resize', 'orientationchange', 'pagehide', 'blur']) {
    window.addEventListener(name, reset);
  }
}

module.exports = bindInput;

return module.exports;
  })({exports:{}});
  modules["./ui/dialogue"] = (function (module) {
'use strict';

function dialogue(input, engine) {
  const { scene, strings, shared } = input;
  const story = document.getElementById('story');
  const answers = document.getElementById('answers');
  const proposal = document.getElementById('proposal');
  const title = part => shared[part][0].toUpperCase() + shared[part].slice(1);

  function add(parent, tag, text, style) {
    const element = document.createElement(tag);
    element.textContent = text;
    if (style) element.className = style;
    parent.appendChild(element);
    return element;
  }

  function button(parent, id, label) {
    const element = add(parent, 'button', label);
    element.type = 'button';
    element.id = id;
    return element;
  }

  function clear() {
    proposal.hidden = true;
    proposal.textContent = '';
    // Index the live collection. Old Safari may not make it iterable.
    for (let i = 0; i < answers.children.length; i++) answers.children[i].setAttribute('aria-pressed', 'false');
  }

  function show(state, focus) {
    clear();
    const node = scene.nodes[state.node];
    story.textContent = '';
    story.setAttribute('data-node', state.node);
    answers.textContent = '';
    if (node.speaker) add(story, 'p', shared[node.speaker], 'speaker');
    const line = add(story, 'p', strings[node.text], 'line');
    for (const choice of engine.choices(state)) {
      const item = button(answers, choice.id, strings[choice.text]);
      item.setAttribute('aria-pressed', 'false');
      item.setAttribute('aria-controls', 'proposal');
    }
    if (focus) {
      line.tabIndex = -1;
      line.focus();
    }
  }

  function review(action, releaseY) {
    clear();
    document.getElementById(action.choiceId).setAttribute('aria-pressed', 'true');
    proposal.hidden = false;
    const heading = add(proposal, 'h2', action.choiceId === 'c_comfort' ? shared.memory : shared.price);
    add(proposal, 'p', action.price);
    if (action.candidates) {
      add(proposal, 'p', shared.choose);
      function combinations(offset, chosen) {
        if (chosen.length === action.capacity) {
          const pick = button(proposal, 'thaw_' + chosen.join('_'), chosen.map(title).join(shared.and));
          pick.targets = chosen;
          return;
        }
        for (let i = offset; i < action.candidates.length; i++) {
          combinations(i + 1, chosen.concat(action.candidates[i]));
        }
      }
      combinations(0, []);
    } else if (action.choiceId === 'c_accept') {
      const parts = action.selected.map(title).join(shared.and) || shared.none;
      add(proposal, 'p', shared.thaw + parts + shared.unused + action.overflow + shared.period, 'details');
    }
    button(proposal, 'cancel', strings['str.' + scene.id + '.cancel']);
    const confirm = !action.candidates && button(proposal, 'confirm', action.confirm);
    heading.tabIndex = -1;
    heading.focus();
    proposal.scrollIntoView(false);
    // The browser may scroll the new panel under the last tap. Keep the
    // confirmation clear of that spot even on a short landscape screen.
    if (confirm && releaseY !== undefined) {
      const bounds = confirm.getBoundingClientRect();
      if (bounds.top <= releaseY + 8 && bounds.bottom >= releaseY - 8) {
        window.scrollBy(0, bounds.top - releaseY - 16);
      }
    }
  }

  function busy(value) {
    const buttons = document.querySelectorAll('article button');
    for (let i = 0; i < buttons.length; i++) buttons[i].disabled = value;
  }

  function recovery(state) {
    document.getElementById('recovery').hidden = false;
    document.getElementById('snapshot').value = JSON.stringify(state, null, 2);
  }

  return { show, clear, review, busy, recovery };
}

module.exports = dialogue;

return module.exports;
  })({exports:{}});
  modules["./ui/scene"] = (function (module) {
'use strict';

function sprite(size, color) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = size;
  const ctx = tile.getContext('2d');
  const r = size / 2;
  const glow = ctx.createRadialGradient(r, r, 0, r, r, r);
  glow.addColorStop(0, 'rgba(' + color + ',.6)');
  glow.addColorStop(.28, 'rgba(' + color + ',.25)');
  glow.addColorStop(1, 'rgba(' + color + ',0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);
  return tile;
}

function frostTile() {
  const tile = document.createElement('canvas');
  tile.width = 256;
  tile.height = 192;
  const ctx = tile.getContext('2d');
  ctx.scale(128, 96);
  const frost = ctx.createRadialGradient(1, 1, .74, 1, 1, 1.36);
  frost.addColorStop(0, 'rgba(144,190,204,0)');
  frost.addColorStop(.6, 'rgba(152,195,210,.32)');
  frost.addColorStop(1, 'rgba(225,243,247,.83)');
  ctx.fillStyle = frost;
  ctx.fillRect(0, 0, 2, 2);
  return tile;
}

function createScene(root, manifest) {
  let tier = 'low';
  let still = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let effects = true;
  let scene;
  let id;
  let layers = [];
  let canvas;
  let sprites;
  let cold = 0;
  let lights = [];
  let frame = 0;
  let last = 0;
  let drag = null;
  let x = 0;
  let y = 0;
  let serial = 0;
  let closed = false;
  const listeners = [];
  const bound = n => Math.max(-1, Math.min(1, n));
  const moving = () => !still && layers.length > 1;

  function listen(target, name, fn, options) {
    target.addEventListener(name, fn, options);
    listeners.push(() => target.removeEventListener(name, fn, options));
  }

  function paint(time) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    lights.forEach((light, i) => {
      const moon = light.kind === 'moon';
      const flicker = moon || still ? 0 : .04 * Math.sin(time * 6 + i) + .025 * Math.sin(time * 11);
      const r = w * light.radius;
      ctx.globalAlpha = (moon ? .42 : .7 + flicker) * (1 - cold * .28);
      ctx.drawImage(moon ? sprites.moon : sprites.fire, w * light.x - r, h * light.y - r, 2 * r, 2 * r);
    });
    ctx.globalCompositeOperation = 'source-over';
    if (cold) {
      ctx.globalAlpha = cold;
      ctx.drawImage(sprites.frost, 0, 0, w, h);
      ctx.strokeStyle = '#d1edf1';
      ctx.lineWidth = .8;
      for (let i = 0; i < cold * 90; i++) {
        const along = (i * .618034) % 1;
        const depth = .007 + (i * .1361) % .047;
        const a = i % 2 ? along : i % 4 ? depth : 1 - depth;
        const b = i % 2 ? i % 4 === 1 ? depth : 1 - depth : along;
        const length = 1 + (i % 5) * .63;
        ctx.globalAlpha = cold * (.52 + .26 * Math.sin(i + time * .8));
        ctx.beginPath();
        for (let j = 0; j < 3; j++) {
          const angle = j * Math.PI / 3 + i;
          const dx = Math.cos(angle) * length;
          const dy = Math.sin(angle) * length;
          ctx.moveTo(a * w - dx, b * h - dy);
          ctx.lineTo(a * w + dx, b * h + dy);
        }
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function draw(time) {
    const dx = moving() ? x * .75 + .16 * Math.sin(time * .31) : 0;
    const dy = moving() ? y * .75 + .1 * Math.sin(time * .23) : 0;
    const width = root.clientWidth;
    const height = root.clientHeight;
    layers.forEach((image, i) => {
      const scale = (i + 1) / layers.length * .035;
      image.style.transform = 'translate3d(' + (dx * width * scale) + 'px,' +
        (dy * height * scale) + 'px,0)';
    });
    paint(time);
  }

  function tick(now) {
    frame = 0;
    if (closed || document.hidden || drag || still) return;
    if (now - last >= 1000 / 30) {
      last = now - (now - last) % (1000 / 30);
      x *= .93;
      y *= .93;
      draw(now / 1000);
    }
    schedule();
  }

  function schedule() {
    if (!frame && !closed && !document.hidden && !drag && !still &&
        (moving() || (canvas && (cold || lights.length)))) frame = window.requestAnimationFrame(tick);
  }

  function stop() {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
    drag = null;
  }

  function resize() {
    stop();
    if (closed || !scene) return;
    const portrait = id === 'threshold_winter' && root.className.indexOf('portrait') !== -1;
    root.style.height = portrait ? Math.round(root.clientWidth * scene.still.height / scene.still.width) + 'px' : '';
    if (canvas) {
      const scale = .5;
      canvas.width = Math.max(1, Math.min(1024, Math.round(root.clientWidth * scale)));
      canvas.height = Math.max(1, Math.min(768, Math.round(root.clientHeight * scale)));
    }
    draw(0);
    schedule();
  }

  function release() {
    stop();
    serial++;
    layers.forEach(image => {
      image.onerror = null;
      image.removeAttribute('src');
    });
    layers = [];
    if (canvas) canvas.width = canvas.height = 0;
    canvas = sprites = null;
    root.textContent = '';
  }

  function mount(flat, empty) {
    release();
    const token = serial;
    const show = scene.ready && !empty;
    lights = show ? scene.lights : [];
    root.className = show ? 'scene painted' + (id === 'threshold_winter' ? ' portrait' : '') : 'scene';
    const split = show && !flat && tier === 'standard' && scene.layers.length;
    const images = !show ? [] : split ? scene.layers : [scene.still];
    const width = scene.still.width;
    const height = scene.still.height;
    images.forEach(crop => {
      const image = document.createElement('img');
      image.alt = '';
      image.draggable = false;
      const span = split ? 108 : 100;
      const edge = split ? 4 : 0;
      image.style.left = (span * (crop.x || 0) / width - edge) + '%';
      image.style.top = (span * (crop.y || 0) / height - edge) + '%';
      image.style.width = span * crop.width / width + '%';
      image.style.height = span * crop.height / height + '%';
      image.onerror = () => {
        if (!closed && serial === token) mount(true, !split);
      };
      image.src = './assets/' + tier + '/' + crop.file + '?v=' + manifest.version;
      layers.push(image);
      root.appendChild(image);
    });
    setEffects();
  }

  function setEffects() {
    if (canvas) {
      canvas.width = canvas.height = 0;
      root.removeChild(canvas);
      canvas = sprites = null;
    }
    if (effects) {
      canvas = document.createElement('canvas');
      if (canvas.getContext('2d')) {
        sprites = { fire: sprite(128, '255,144,63'), moon: sprite(128, '147,193,240'), frost: frostTile() };
        root.appendChild(canvas);
      } else canvas = null;
    }
    resize();
  }

  function load(name, quality) {
    if (closed) return;
    id = name;
    tier = quality || tier;
    scene = manifest[tier][id];
    x = y = 0;
    mount(false, false);
  }

  function update(body, kalma) {
    if (closed || !scene) return;
    cold = Math.min(1, body.frozen.length / 5 + Math.max(0, kalma || 0) * .06);
    paint(0);
    schedule();
  }

  function begin(point) {
    if (!moving()) return;
    stop();
    drag = { id: point.identifier, x: point.clientX, y: point.clientY, dx: x, dy: y };
  }
  function move(point) {
    if (!drag || point.identifier !== drag.id) return;
    const dx = point.clientX - drag.x;
    const dy = point.clientY - drag.y;
    if (dx * dx + dy * dy <= 64) return;
    x = bound(drag.dx + dx / root.clientWidth * 3);
    y = bound(drag.dy + dy / root.clientHeight * 3);
    draw(last / 1000);
  }
  function end() {
    drag = null;
    schedule();
  }
  listen(root, 'mousedown', e => { if (!e.button) begin(e); });
  listen(window, 'mousemove', move);
  listen(window, 'mouseup', end);
  listen(root, 'touchstart', e => { if (e.touches.length === 1) begin(e.touches[0]); }, { passive: true });
  listen(document, 'touchstart', e => { if (e.touches.length > 1) end(); }, { passive: true });
  listen(root, 'touchmove', e => {
    if (drag && e.touches.length === 1) {
      e.preventDefault();
      move(e.touches[0]);
    }
  }, { passive: false });
  for (const name of ['touchend', 'touchcancel']) listen(root, name, end);
  for (const name of ['resize', 'orientationchange', 'pageshow']) listen(window, name, resize);
  listen(window, 'pagehide', stop);
  listen(window, 'blur', end);
  listen(document, 'visibilitychange', () => document.hidden ? stop() : resize());
  return {
    load, update, resize,
    get tier() { return tier; },
    get still() { return still; },
    get effects() { return effects; },
    toggleTier() { load(id, tier === 'low' ? 'standard' : 'low'); },
    toggleMotion() { still = !still; resize(); },
    toggleEffects() { effects = !effects; if (!closed) setEffects(); },
    destroy() { closed = true; listeners.forEach(remove => remove()); release(); }
  };
}

module.exports = createScene;

return module.exports;
  })({exports:{}});
  modules["./ui/audio"] = (function (module) {
'use strict';

function createAudio(manifest, status) {
  const stream = document.createElement('audio');
  const tracks = manifest.tracks;
  const slots = new Map();
  let context;
  let current = null;
  let speech = null;
  let wanted = false;
  let playId = 0;
  let closed = false;
  let unlocked = false;
  const url = (track, ext) => './assets/audio/' + track.id + '.' + ext + '?v=' + manifest.version;

  function play() {
    const request = ++playId;
    const blocked = error => {
      if (closed || request !== playId || !(wanted || speech)) return;
      // A first touch that became a scroll does not unlock playback on iOS.
      // Let the next gesture try again.
      if (error && error.name === 'NotAllowedError') unlocked = false;
      status('blocked');
    };
    try {
      const result = stream.play();
      if (result && result.catch) result.catch(blocked);
    } catch (error) { blocked(error); }
  }

  function source(track, loop, position) {
    const line = speech;
    stream.pause();
    stream.loop = loop;
    stream.textContent = '';
    for (const ext of ['m4a', 'mp3']) {
      const node = document.createElement('source');
      node.type = ext === 'm4a' ? 'audio/mp4' : 'audio/mpeg';
      node.src = url(track, ext);
      // A missing spoken line must not hold the shared stream forever.
      if (ext === 'mp3') node.onerror = () => { if (line && line === speech) finish(); };
      stream.appendChild(node);
    }
    stream.onloadedmetadata = () => { if (position) stream.currentTime = position; };
    stream.load();
  }

  stream.preload = 'auto';
  if (tracks.length) {
    current = tracks[0];
    wanted = true;
    source(current, true, 0);
  }

  function unlock() {
    const Context = window.AudioContext || window.webkitAudioContext;
    try {
      if (!context && Context) context = new Context();
      if (context && (context.state === 'suspended' || context.state === 'interrupted')) {
        const resume = context.resume();
        if (resume && resume.catch) resume.catch(() => {});
      }
    } catch (error) { /* Streamed playback may still work. */ }
    if (unlocked) return;
    unlocked = true;
    if (!speech && wanted) status(current.title);
    if (speech || wanted) play();
  }
  const gestures = ['touchend', 'mouseup', 'keydown'];
  gestures.forEach(name => document.addEventListener(name, unlock, true));

  function music(index) {
    if (closed) return;
    if (index < 0) {
      wanted = false;
      if (!speech) stream.pause();
      status('silent');
      return;
    }
    const next = tracks[index];
    if (!next) return;
    wanted = true;
    if (speech) {
      if (next !== current) speech.position = 0;
      if (stream.paused) play();
    } else {
      if (next !== current) source(next, true, 0);
      play();
    }
    current = next;
    status(next.title);
  }

  function speak(track) {
    if (closed || speech) return;
    speech = { position: stream.currentTime || 0 };
    source(track, false, 0);
    play();
  }
  function finish() {
    if (!speech || closed) return;
    const position = speech.position;
    speech = null;
    if (current) source(current, true, position);
    if (wanted && current) play();
  }
  stream.onended = finish;

  function stop(id) {
    const slot = slots.get(id);
    if (!slot) return;
    if (!slot.node) {
      // Keep the reservation until the outstanding decode returns.
      slot.cancelled = true;
      return;
    }
    slot.node.onended = null;
    slot.node.stop();
    slot.node.disconnect();
    slot.node.buffer = null;
    slots.delete(id);
  }

  function cue(id, bytes, seconds, loop) {
    if (closed || !context || slots.has(id) || !(seconds > 0 && seconds <= 20)) return false;
    const samples = Math.ceil(seconds * context.sampleRate);
    let total = samples;
    let loops = loop ? 1 : 0;
    let effects = loop ? 0 : samples;
    slots.forEach(slot => {
      total += slot.samples;
      if (slot.loop) loops++;
      else effects += slot.samples;
    });
    if (loops > 2 || effects > context.sampleRate * 20 || total * 4 >= 12000000) return false;
    const slot = { loop, samples };
    slots.set(id, slot);
    const fail = () => slots.delete(id);
    try {
      const pending = context.decodeAudioData(bytes, buffer => {
        if (closed || slot.cancelled || buffer.numberOfChannels !== 1 ||
            buffer.length > samples || buffer.duration > seconds) return fail();
        const node = context.createBufferSource();
        slot.node = node;
        node.buffer = buffer;
        node.loop = loop;
        node.onended = () => {
          node.disconnect();
          node.buffer = null;
          slots.delete(id);
        };
        node.connect(context.destination);
        node.start();
      }, fail);
      // Newer browsers also return a promise. The callbacks already handle it.
      if (pending && pending.catch) pending.catch(() => {});
      return true;
    } catch (error) {
      fail();
      return false;
    }
  }

  function destroy() {
    closed = true;
    gestures.forEach(name => document.removeEventListener(name, unlock, true));
    slots.forEach((value, id) => stop(id));
    stream.pause();
    stream.textContent = '';
    stream.load();
    if (context) context.close();
  }
  return { music, speak, cue, stop, destroy };
}

module.exports = createAudio;

return module.exports;
  })({exports:{}});
  modules["./ui/transfer"] = (function (module) {
'use strict';

const codes = require("./state/savecode");
const get = id => document.getElementById(id);

function transfer(engine, words, strings, scene) {
  let reviewed = null;
  let source;
  const incoming = get('incoming');

  function cancel() {
    reviewed = null;
    get('replacement').hidden = true;
    get('resetReview').hidden = true;
    get('notice').textContent = '';
  }
  incoming.addEventListener('input', cancel);

  function show(state, generation) {
    cancel();
    const result = codes.encode(state, generation);
    get('code').value = result.code;
    get('copyStatus').textContent = result.long ? words.long : '';
    const pieces = get('pieces');
    pieces.textContent = '';
    result.sections.forEach((section, i) => {
      const field = document.createElement('textarea');
      field.id = 'piece' + i;
      field.rows = 3;
      field.readOnly = true;
      field.value = section;
      const label = words.part + (i + 1) + words.of + result.sections.length;
      field.setAttribute('aria-label', label);
      const button = document.createElement('button');
      button.id = 'copy' + i;
      button.textContent = words.copy + words.separator + label;
      pieces.appendChild(field);
      pieces.appendChild(button);
    });
  }

  function copy(id) {
    const field = get(id === 'copy' ? 'code' : 'piece' + id.slice(4));
    field.focus();
    field.select();
    field.setSelectionRange(0, field.value.length);
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (error) { /* selection remains available */ }
    get('copyStatus').textContent = ok ? words.copied : words.manual;
  }

  function preview() {
    cancel();
    try {
      source = incoming.value;
      reviewed = codes.decode(source, engine.restore).state;
      const option = reviewed.events[reviewed.events.length - 1];
      const last = option ? strings['str.' + scene.id + '.c_' + option.slice(4)] : words.start;
      get('summary').textContent = words.summary + words.separator + last + ' ' + strings[scene.nodes[reviewed.node].text];
      get('replacement').hidden = false;
      get('decline').focus();
    } catch (error) {
      get('notice').textContent = words.invalid;
    }
  }

  return { show, copy, preview, cancel, current: () => source === incoming.value && reviewed };
}

module.exports = transfer;

return module.exports;
  })({exports:{}});
  modules["./main"] = (function (module) {
'use strict';

const { createDecision, canonical } = require("./state/decision");
const { openStorage } = require("./state/storage");
const dialogue = require("./ui/dialogue");
const bindInput = require("./ui/input");
const createScene = require("./ui/scene");
const createAudio = require("./ui/audio");
const transfer = require("./ui/transfer");
const get = id => document.getElementById(id);

async function start(input) {
  const { assets, shared } = input;
  const engine = createDecision(input);
  const view = dialogue(input, engine);
  const codes = transfer(engine, shared, input.strings, input.scene);
  let state = engine.start();
  let storage;
  let damaged;
  let saved;
  let proposal = null;
  let writing = false;
  let scene;
  let sound;

  function display() {
    get('low').setAttribute('aria-pressed', String(scene.tier === 'low'));
    get('still').setAttribute('aria-pressed', String(scene.still));
    get('effects').setAttribute('aria-pressed', String(scene.effects));
  }

  if (window.requestAnimationFrame) {
    scene = createScene(get('scene'), assets);
    scene.load('threshold_winter');
    display();
    const status = label => { get('trackStatus').textContent = shared[label] || label; };
    sound = createAudio(assets, status);
    if (!assets.tracks.length) status('noTracks');
    else assets.tracks.concat({ title: shared.silent }).forEach((track, i) => {
      const button = document.createElement('button');
      button.id = 'track_' + (track.id ? i : -1);
      button.textContent = track.title;
      get('tracks').appendChild(button);
    });
  }

  function panel(button, name, open) {
    get(name).hidden = !open;
    get(button).setAttribute('aria-expanded', String(open));
  }

  function render(focus) {
    view.show(state, focus);
    get('bodyState').textContent = state.frozen.length ?
      shared.frozen + shared.separator + state.frozen.map(part => shared[part]).join(shared.listSeparator) : shared.warm;
    if (scene) scene.update(state);
    get('damage').hidden = !damaged;
    get('recovery').hidden = !!storage;
    if (!storage) {
      view.recovery(state);
      panel('transfer', 'codes', true);
    }
    if (!get('codes').hidden && typeof TextEncoder !== 'undefined') {
      codes.show(state, storage ? saved.generation : state.revision + 1);
    }
  }

  async function persist() {
    try {
      if (storage) saved = await storage.save(state, saved);
    } catch (error) {
      // Recheck the published save. If another tab moved it on, its answer
      // stands and this one is discarded. Otherwise keep the result in memory.
      const current = await storage.load().catch(() => null);
      if (current && (!saved || current.generation > saved.generation)) {
        saved = current;
        state = current.state;
      } else {
        storage = null;
      }
    }
  }

  try {
    storage = await openStorage(window, engine.restore, canonical);
    saved = await storage.load();
    if (saved) state = saved.state;
    else await persist();
  } catch (error) {
    if (error.corrupt) {
      damaged = { storage, snapshot: error.snapshot };
      get('unreadable').hidden = error.readable;
    }
    storage = null;
  }
  render(false);

  function cancel(focus) {
    if (writing) return;
    codes.cancel();
    if (!proposal) return;
    const source = get(proposal.choiceId);
    proposal = null;
    engine.cancel();
    view.clear();
    if (focus) source.focus();
  }

  async function replace(reset) {
    const target = reset ? engine.start() : codes.current();
    if (!target || (reset && (!damaged || get('resetReview').hidden))) return;
    cancel(false);
    writing = true;
    view.busy(true);
    try {
      if (reset) {
        saved = await damaged.storage.reset(target, damaged.snapshot);
        storage = damaged.storage;
        damaged = null;
      } else if (storage) saved = await storage.replace(target, saved);
      state = target;
      get('incoming').value = '';
      panel('transfer', 'codes', false);
      render(true);
    } catch (error) {
      panel('transfer', 'codes', true);
      get('notice').textContent = shared.failed;
    }
    writing = false;
    view.busy(false);
  }

  async function activate(button, releaseY) {
    if (writing) return;
    const id = button.id;
    if (id === 'replace' || id === 'erase') return replace(id === 'erase');
    if (id === 'cancel') return cancel(true);
    if (id === 'confirm') {
      if (!proposal) return;
      const next = engine.commit(state, proposal);
      proposal = null;
      if (state !== next) {
        writing = true;
        view.busy(true);
        state = next;
        await persist();
        writing = false;
      }
      render(true);
      return;
    }
    const choice = button.targets && proposal ? proposal.choiceId : id;
    cancel(false);
    if (id === 'size') {
      const large = document.documentElement.classList.toggle('large');
      button.setAttribute('aria-pressed', String(large));
      if (scene) scene.resize();
    } else if (id === 'reset') {
      get('resetReview').hidden = false;
      get('keep').focus();
    } else if (id === 'keep' || id === 'decline') {
      get(id === 'keep' ? 'reset' : 'preview').focus();
    } else if (id === 'preview') {
      codes.preview();
    } else if (id.startsWith('copy')) {
      codes.copy(id);
    } else if (id === 'transfer' || id === 'settings' || id === 'music' || id === 'sections') {
      const name = button.getAttribute('aria-controls');
      panel(id, name, get(name).hidden);
      if (id === 'settings' && !get(name).hidden) {
        get('low').focus();
        get('display').scrollIntoView(true);
      }
      if (id === 'transfer' && !get(name).hidden) codes.show(state, storage ? saved.generation : state.revision + 1);
    } else if (id === 'september' || id === 'winter' || id === 'table') {
      scene.load(id === 'table' ? input.scene.visual : 'threshold_' + id);
      for (const name of ['september', 'winter', 'table']) {
        get(name).setAttribute('aria-pressed', String(id === name));
      }
    } else if (id.startsWith('track_')) {
      sound.music(Number(id.slice(6)));
    } else if (id === 'low' || id === 'effects' || id === 'still') {
      if (id === 'low') scene.toggleTier();
      if (id === 'effects') scene.toggleEffects();
      if (id === 'still') scene.toggleMotion();
      display();
    } else {
      proposal = engine.preview(state, choice, button.targets);
      view.review(proposal, releaseY);
    }
  }

  bindInput(document.querySelector('main'), activate, () => cancel(true));
}

module.exports = start;

return module.exports;
  })({exports:{}});
  modules["./main"]({"scene":{"id":"a1_kekri_home_01","act":1,"chapter":"a1_c1","type":"dialogue","nightTypes":["set_piece"],"location":"riverbanks_family_house","visual":"family_house_autumn_night","watchCost":0,"change":["relationship","resource"],"dilemma":"d02_second_cup","requires":[{"flag":"met_night_parish","eq":true},{"host":"kaarin"},{"home":"riverbanks"}],"start":"n1","nodes":{"n1":{"speaker":"kaarin","portrait":"kaarin_wary","text":"str.a1_kekri_home_01.n1","choices":[{"id":"c_accept","text":"str.a1_kekri_home_01.c_accept","effects":[{"thaw":{"count":2,"choose":true}},{"incident":{"id":"d02_accept_hunger","person":"elin_husband","cause":"hunger","halves":2,"origin":"d02_accept"}},{"record":{"dilemma":"d02_second_cup","option":"accept"}}],"next":"n2"},{"id":"c_leave","text":"str.a1_kekri_home_01.c_leave","effects":[{"supply":{"household":"elin","item":"rye","count":1}},{"record":{"dilemma":"d02_second_cup","option":"leave"}}],"next":"n3"},{"id":"c_comfort","once":true,"text":"str.a1_kekri_home_01.c_comfort","requires":[{"frozen":"tongue","eq":false},{"line":"mother_sang","state":"own"}],"effects":[],"next":"n1b"}]},"n1b":{"speaker":"kaarin","portrait":"kaarin_soft","text":"str.a1_kekri_home_01.n1b","choicesFrom":"n1"},"n2":{"end":true,"text":"str.a1_kekri_home_01.n2"},"n3":{"end":true,"text":"str.a1_kekri_home_01.n3"}}},"strings":{"str.a1_kekri_home_01.n1":"Elin came for the rye. I told her whose it was. I can still catch her.","str.a1_kekri_home_01.c_accept":"Take the cup.","str.a1_kekri_home_01.c_leave":"Leave it for Elin.","str.a1_kekri_home_01.c_comfort":"Mother used to hum over the salt. You're doing it now.","str.a1_kekri_home_01.n1b":"I thought that was the kettle. Here. It's getting cold.","str.a1_kekri_home_01.n2":"Kaarin pulls her stool up to mine. She leaves the cup where I can reach it.","str.a1_kekri_home_01.n3":"She wraps the rye in her apron and goes out without her shoes.","str.a1_kekri_home_01.cancel":"Cancel","str.a1_kekri_home_01.confirm_accept":"Take the cup","str.a1_kekri_home_01.confirm_leave":"Send Elin the rye","str.a1_kekri_home_01.confirm_comfort":"Speak to Kaarin","str.a1_kekri_home_01.price_accept":"Thaw up to two frozen parts. Elin’s husband misses a meal. Your family will keep the fire and set your Christmas place.","str.a1_kekri_home_01.price_leave":"Elin gets the rye. No warmth tonight. No place at Christmas.","str.a1_kekri_home_01.price_comfort":"Tell her what you remember. The cup can wait."},"dilemmas":[{"id":"d02_second_cup","options":{"accept":{"place":true,"shelter":"family","meeting":"wash_steps"},"leave":{"place":false,"shelter":"elin","meeting":"elin_terms"}},"echoes":[{"id":"d02_shelter","due":"a1_c3","speaker":"shelter_keeper","fallback":"washer"},{"id":"d02_inquiry","due":"a2_c2","speaker":"courier","fallback":"washer"},{"id":"d02_table","due":"epilogue","speaker":"table_keeper","fallback":"neighbour"}]}],"state":{"schema":1,"fixture":"d2","revision":0,"act":1,"chapter":"a1_c1","night":8,"phase":"set_piece","scene":"a1_kekri_home_01","node":"n1","home":"riverbanks","met_night_parish":true,"keeper":"kaarin","adults":["kaarin","risto"],"neighbour":"maija","available":["kaarin","risto","maija","elin","elin_husband"],"host":"kaarin","frozen":["hands","face"],"mother_sang":"own","familyRye":1,"elinRye":0,"incidents":[],"once":[],"events":[],"choice":null,"place":null,"shelter":null,"meeting":null,"pending":[]},"assets":{"version":8,"tracks":[],"standard":{"threshold_september":{"ready":true,"still":{"file":"september_neutral.jpg","width":1024,"height":768},"layers":[],"lights":[]},"threshold_winter":{"ready":true,"still":{"file":"kalela_winter_night.jpg","width":798,"height":1080},"layers":[],"lights":[]},"family_house_autumn_night":{"ready":false,"still":{"file":"family_house_autumn_night.jpg","width":2048,"height":1536},"layers":[{"role":"far","file":"family_house_autumn_night_far.jpg","x":0,"y":0,"width":2048,"height":1536},{"role":"midground","file":"family_house_autumn_night_midground.png","x":0,"y":768,"width":2048,"height":768},{"role":"foreground","file":"family_house_autumn_night_foreground.png","x":0,"y":1024,"width":2048,"height":512}],"lights":[{"kind":"moon","x":0.25,"y":0.23,"radius":0.32},{"kind":"hearth","x":0.66,"y":0.58,"radius":0.22}]}},"low":{"threshold_september":{"ready":true,"still":{"file":"september_neutral.jpg","width":640,"height":480},"layers":[],"lights":[]},"threshold_winter":{"ready":true,"still":{"file":"kalela_winter_night.jpg","width":532,"height":720},"layers":[],"lights":[]},"family_house_autumn_night":{"ready":false,"still":{"file":"family_house_autumn_night.jpg","width":1536,"height":1152},"layers":[{"role":"far","file":"family_house_autumn_night_far.jpg","x":0,"y":0,"width":1536,"height":1152},{"role":"midground","file":"family_house_autumn_night_midground.png","x":0,"y":576,"width":1536,"height":576},{"role":"foreground","file":"family_house_autumn_night_foreground.png","x":0,"y":768,"width":1536,"height":384}],"lights":[{"kind":"moon","x":0.25,"y":0.23,"radius":0.32},{"kind":"hearth","x":0.66,"y":0.58,"radius":0.22}]}}},"shared":{"memory":"A memory","price":"The price","thaw":"Chosen to thaw · ","unused":". Unused warmth · ","none":"None","and":" and ","choose":"Choose which parts to thaw.","copy":"Copy","copied":"Copied.","manual":"Select and copy the highlighted text by hand.","long":"This code is long. You can copy it in numbered sections.","invalid":"This code is incomplete, damaged or for a different story. Your place is unchanged.","failed":"The save could not be changed. Reload to check your place.","silent":"Music off","blocked":"Tap a track to resume playback.","noTracks":"No recordings are installed for this trial.","part":"Section ","of":" of ","summary":"Act I · Night 8 · The Second Cup","start":"Before the first answer","frozen":"Frozen","warm":"All parts warm","pageTitle":"The Second Cup — The Night Parish","gameTitle":"The Night Parish","largerText":"Larger text","musicNote":"♪","soundtrack":"Soundtrack","damageTitle":"Unreadable save","unreadable":"Neither copy of The Second Cup can be read. You can keep playing in memory or start again.","reset":"Review reset","resetWarning":"Both damaged copies will be erased. The story will start again at Kaarin’s table.","cancel":"Cancel","erase":"Erase damaged saves and restart The Second Cup","display":"Display","low":"Low memory","still":"Reduce motion","effects":"Light and frost","painting":"Painting trial · Sauna threshold","september":"September","winter":"Winter","table":"Dialogue only","setting":"Riverbanks · Night 8 · After dusk","storyTitle":"The Second Cup","recovery":"Your progress is only in memory. Copy the save code below before leaving this page.","snapshot":"Test only · D2 diagnostic JSON","transfer":"Save or restore","codes":"Test only · The Second Cup","code":"Your save code","copyFull":"Copy full code","sections":"Numbered sections","incoming":"Paste a full code or its sections, one per line in any order.","preview":"Review saved game","replace":"Replace my place in The Second Cup","noscript":"Turn on JavaScript to speak to Kaarin.","reviewChoice":"Review your choice","kaarin":"Kaarin","feet":"feet","hands":"hands","face":"face","tongue":"tongue","heart":"heart","separator":" · ","listSeparator":", ","period":".","winterCredit":"Winter painting: Akseli Gallen-Kallela, Kalela on a Winter Night (1896). Public domain.","winterSource":"Wikimedia Commons"}});
})();
