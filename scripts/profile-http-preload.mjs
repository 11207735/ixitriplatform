// Isolated Node/Next diagnostic only. Never imported by the application/Worker.
import { Server } from "node:http";
import { performance } from "node:perf_hooks";

const emit = Server.prototype.emit;
Server.prototype.emit = function (event, ...args) {
  if (event === "request") {
    const [request, response] = args;
    const started = performance.now();
    const cpu = process.cpuUsage();
    response.once("finish", () => {
      const usage = process.cpuUsage(cpu);
      console.log(
        "IXITRI_PROFILE " +
          JSON.stringify({
            path: new URL(request.url, "http://localhost").pathname,
            rsc: request.headers.rsc === "1",
            status: response.statusCode,
            wallMs: performance.now() - started,
            processCpuMs: (usage.user + usage.system) / 1000,
          }),
      );
    });
  }
  return emit.call(this, event, ...args);
};
