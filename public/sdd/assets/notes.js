(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const safeStorage = { get(key) { try { return localStorage.getItem(key); } catch { return null; } }, set(key, value) { try { localStorage.setItem(key, value); } catch {} } };
  const savedTheme = safeStorage.get('sdd-notes-theme');
  function setTheme(dark) { document.documentElement.dataset.theme = dark ? 'dark' : 'light'; $('theme-toggle').textContent = dark ? '切换浅色' : '切换深色'; $('theme-toggle').setAttribute('aria-pressed', String(dark)); }
  setTheme(savedTheme === 'dark');
  $('theme-toggle').addEventListener('click', () => { const dark = document.documentElement.dataset.theme !== 'dark'; setTheme(dark); safeStorage.set('sdd-notes-theme', dark ? 'dark' : 'light'); });
  $('print-note').addEventListener('click', () => window.print());
  function updateProgress() { const max = document.documentElement.scrollHeight - innerHeight; $('reading-progress').style.width = `${max > 0 ? Math.min(100, Math.max(0, scrollY / max * 100)) : 0}%`; }
  addEventListener('scroll', updateProgress, { passive: true }); addEventListener('resize', updateProgress); updateProgress();
  if ('IntersectionObserver' in window) {
    const navLinks = [...document.querySelectorAll('.toc a')];
    const observer = new IntersectionObserver(entries => { for (const entry of entries) { if (entry.isIntersecting) navLinks.forEach(a => a.setAttribute('aria-current', String(a.hash === '#' + entry.target.id))); } }, { rootMargin: '-10% 0px -68% 0px', threshold: 0 });
    document.querySelectorAll('main section[id]').forEach(section => observer.observe(section));
  }
  document.querySelectorAll('input[name="import-policy"]').forEach(input => input.addEventListener('change', () => {
    const partial = input.value === 'partial';
    $('result-count').textContent = partial ? '2' : '0';
    $('result-message').textContent = partial ? '第 1、3 行入库，第 2 行记录在失败清单。' : '第 2 行校验失败，三行都不写入。';
    const records = $('result-records'); records.replaceChildren();
    [1,2,3].forEach(row => { const accepted = partial && row !== 2; const span = document.createElement('span'); span.className = accepted ? 'accepted' : 'rejected'; span.textContent = `行 ${row} ${accepted ? '已写入' : '未写入'}`; records.append(span); });
    $('policy-spec').textContent = partial ? '新 FR-04：有效行入库，错误行跳过。重复编码等关联规则也需同步确认。' : 'FR-04：任意一行校验失败，整批不写入数据库。';
    $('policy-plan').textContent = partial ? '区分有效与错误记录；明确成功计数、失败清单、事务边界和重试规则。' : '先完成全部校验，再在事务中批量写入。写入失败也要保证回滚。';
    $('policy-test').textContent = partial ? '这份示例文件预期新增 2 条；失败清单仅包含第 2 行。' : '包含错误行的这份文件，导入后新增数量应为 0。';
  }));
  const stages = {
    specify: ['把需求整理成明确的功能规格','功能描述、已有业务材料和范围约束。','spec.md：用户场景、功能要求与验收条件。','确认描述是否符合业务意图，检查 AI 是否把假设写成事实。','导入案例：明确只新增物资，并列出权限、必填字段和失败行为。'],
    clarify: ['把关键歧义变成明确的决定','已有规格，以及尚未决定的关键问题。','更新后的 spec.md，保留已确认的答案。','与需求负责人确认业务取舍，避免由 AI 默默决定。','导入案例：确认“任何行失败则整批不写入”，再据此设计事务。'],
    plan: ['把业务行为变成可实现的技术方案','规格、项目原则、现有代码和技术约束。','plan.md，以及需要的数据模型、接口约定等材料。','审核接口、数据、事务和边界处理，确认方案适合已有项目。','导入案例：先完整校验，再由服务层事务批量新增；写入失败要回滚。'],
    checklist: ['检查需求是否完整、清楚、一致','规格与关注点，例如权限、错误处理或数据一致性。','需求质量检查清单；定制清单由审核者判断。','逐项确认要求是否清楚。清单勾选不表示业务测试已经通过。','导入案例：错误行号是否定义？重复编码的处理规则是否完整？'],
    tasks: ['把方案拆成有依赖顺序的工作','spec.md、plan.md 和可用设计材料。','tasks.md：按用户故事组织的执行任务。','检查任务是否覆盖关键规则；明确要求测试任务和所需证据。','导入案例：文件解析、字段校验、权限、事务写入、错误返回和验证。'],
    analyze: ['只读核对规格、方案与任务的矛盾','spec.md、plan.md、tasks.md。','冲突、遗漏和歧义报告，不直接修改这些文件。','判断问题来自哪里，修正对应材料后再进入实现。','导入案例：规格要求整批失败，但方案却逐行提交；这里需要先修正。'],
    implement: ['按任务实现代码并执行所要求的验证','任务清单、规格、方案和项目代码。','代码变更、任务进度，以及实际执行的检查结果。','阅读代码差异，核对权限、SQL、事务与测试证据，记录未验证事项。','导入案例：运行错误行、重复编码及写入中途失败的测试，核对数据库状态。'],
    converge: ['找出尚未实现的要求，追加任务','当前代码，以及本功能的规格、方案和任务。','存在缺项时，在 tasks.md 末尾追加待完成任务。','审查遗漏后继续调用 implement；完成后仍需实际测试与团队评审。','导入案例：发现缺少普通用户拒绝导入的验证，补入任务后继续实施。']
  };
  const tabs = [...document.querySelectorAll('[data-stage]')];
  function selectStage(tab, focus=false) {
    tabs.forEach(item => { const active=item===tab; item.setAttribute('aria-selected',String(active)); item.tabIndex=active?0:-1; });
    const name=tab.dataset.stage, data=stages[name]; $('stage-panel').setAttribute('aria-labelledby',tab.id); $('stage-name').textContent=name;
    ['stage-heading','stage-input','stage-output','stage-human','stage-example'].forEach((id,i)=>$(id).textContent=data[i]); if(focus)tab.focus();
  }
  tabs.forEach((tab,index) => { tab.addEventListener('click',()=>selectStage(tab)); tab.addEventListener('keydown',event=>{let next=index;if(event.key==='ArrowRight'||event.key==='ArrowDown')next=(index+1)%tabs.length;else if(event.key==='ArrowLeft'||event.key==='ArrowUp')next=(index-1+tabs.length)%tabs.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=tabs.length-1;else return;event.preventDefault();selectStage(tabs[next],true);});});
  $('load-flow').addEventListener('click',()=>{
    const box=$('flow-embed'),button=$('load-flow');
    if(!box.firstChild){const frame=document.createElement('iframe');frame.src='spec-kit-workflow.html?from=index.html';frame.title='Spec Kit 完整交互流程图';frame.loading='lazy';box.append(frame);}
    box.hidden=!box.hidden;button.setAttribute('aria-expanded',String(!box.hidden));button.textContent=box.hidden?'在笔记中打开交互图':'收起交互图';
  });
  const traces={permission:['只有管理员可以导入','服务端权限检查','普通用户调用导入接口','请求被拒绝，数据库没有新增'],atomic:['任意一行失败，整批不写入','校验流程与写入事务','3 行中有 1 行数量为零','数据库新增为 0，返回错误原因'],error:['返回错误行号和具体原因','错误收集与响应结构','在第 2 行制造数量错误','返回第 2 行及准确的数量提示']};
  document.querySelectorAll('[data-trace]').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('[data-trace]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));['trace-rule','trace-code','trace-case','trace-proof'].forEach((id,i)=>$(id).textContent=traces[button.dataset.trace][i]);}));
  const checks=[...document.querySelectorAll('[data-check]')];
  function updateChecks(){ $('check-progress').textContent=`${checks.filter(c=>c.checked).length} / ${checks.length}`; }
  checks.forEach(check=>{check.checked=safeStorage.get('sdd-practice-'+check.dataset.check)==='1';check.addEventListener('change',()=>{safeStorage.set('sdd-practice-'+check.dataset.check,check.checked?'1':'0');updateChecks();});});updateChecks();
  $('reset-checks').addEventListener('click',()=>{checks.forEach(check=>{check.checked=false;safeStorage.set('sdd-practice-'+check.dataset.check,'0');});updateChecks();});
  $('copy-prompt').addEventListener('click',async()=>{const text=$('practice-prompt').textContent;try{if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(text);else{const area=document.createElement('textarea');area.value=text;area.style.position='fixed';area.style.opacity='0';document.body.append(area);area.select();const ok=document.execCommand('copy');area.remove();if(!ok)throw new Error('copy');}$('copy-status').textContent='已复制，可粘贴到 AI 编码工具中。';}catch{$('copy-status').textContent='浏览器未允许复制，请选中提示词手动复制。';}});
})();
