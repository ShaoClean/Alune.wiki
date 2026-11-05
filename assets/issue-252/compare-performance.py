import json, sys
old=json.load(open(sys.argv[1]));new=json.load(open(sys.argv[2]));rows=[];cleanup=[]
assert old['samples']==new['samples']==20
assert old['node']==new['node'] and old['platform']==new['platform'] and old['arch']==new['arch']
for before,after in zip(old['results'],new['results']):
 assert before['name']==after['name']
 for mode in ['cold','warm']:
  for operation,stats in before['summary'][mode].items():
   for quantile,value in stats.items():
    actual=after['summary'][mode][operation][quantile];limit=value*1.2 if value>=50 else value+10
    rows.append({'profile':before['name'],'mode':mode,'metric':operation+'.'+quantile,'baseline':value,'candidate':actual,'limit':limit,'pass':actual<=limit})
  beforeMemory=max(x['peakRssKiB'] for x in before['cold']) if mode=='cold' else before['warm']['peakRssKiB']
  afterMemory=max(x['peakRssKiB'] for x in after['cold']) if mode=='cold' else after['warm']['peakRssKiB']
  rows.append({'profile':before['name'],'mode':mode,'metric':'peakRssKiB','baseline':beforeMemory,'candidate':afterMemory,'limit':beforeMemory*1.2,'pass':afterMemory<=beforeMemory*1.2})
 for sample in [*after['cold'],after['warm']]:cleanup.extend(sample['remainingProcesses'])
result={'harnessSha':new['sha'],'baselineImplementationSha':old['implementationSha'],'candidateImplementationSha':new['implementationSha'],'dirty':old['dirty'] or new['dirty'],'samples':20,'checks':rows,'remainingObservedProcesses':cleanup}
json.dump(result,open(sys.argv[3],'w'),indent=2)
print('passed',sum(r['pass'] for r in rows),'/',len(rows),'dirty',result['dirty'],'remainingObservedProcesses',cleanup)
for r in rows:
 if not r['pass']:print(r)
