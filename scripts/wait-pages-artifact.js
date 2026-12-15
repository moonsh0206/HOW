import {waitForPagesArtifact} from './lib/pagesArtifact.js';
const artifact=await waitForPagesArtifact({repo:process.env.GITHUB_REPOSITORY,runId:process.env.GITHUB_RUN_ID,token:process.env.GH_TOKEN});
console.log('Confirmed github-pages artifact '+artifact.id+' in this workflow run.');
