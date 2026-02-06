import TEST_CONFIG from '../testConfig.js';

class TestReporter {
  constructor() {
    this.results = [];
    this.currentSuite = null;
    this.totalTests = 0;
    this.passedTests = 0;
    this.failedTests = 0;
    this.skippedTests = 0;
  }

  log(message, type = 'info') {
    const colors = {
      info: '\x1b[36m',    // Cyan
      success: '\x1b[32m', // Green
      error: '\x1b[31m',   // Red
      warning: '\x1b[33m', // Yellow
      reset: '\x1b[0m'
    };
    
    if (type === 'info') {
      console.log(message);
    } else {
      console.log(`${colors[type]}${message}${colors.reset}`);
    }
  }

  startSuite(suiteName) {
    this.currentSuite = suiteName;
    console.log('\n' + '━'.repeat(60));
    this.log(`🧪 ${suiteName}`, 'info');
    console.log('━'.repeat(60));
  }

  reportTest(testName, passed, duration, error = null) {
    this.totalTests++;
    const icon = passed ? '✅' : '❌';
    const durationStr = `(${duration}ms)`;
    
    if (passed) {
      this.passedTests++;
      if (TEST_CONFIG.verbose) {
        this.log(`  ${icon} ${testName} ${durationStr}`, 'success');
      }
    } else {
      this.failedTests++;
      this.log(`  ${icon} ${testName} ${durationStr}`, 'error');
      if (error && TEST_CONFIG.verbose) {
        this.log(`     Error: ${error.message}`, 'error');
      }
    }
    
    this.results.push({
      suite: this.currentSuite,
      test: testName,
      passed,
      duration,
      error
    });
  }

  reportSkip(testName, reason) {
    this.totalTests++;
    this.skippedTests++;
    this.log(`  ⏭️  ${testName} (${reason})`, 'warning');
  }

  printSummary() {
    console.log('\n' + '━'.repeat(60));
    this.log('📊 TEST SUMMARY', 'info');
    console.log('━'.repeat(60));
    
    const totalDuration = this.results.reduce((sum, r) => sum + r.duration, 0);
    
    console.log(`  Total Test Suites: ${new Set(this.results.map(r => r.suite)).size}`);
    console.log(`  Total Tests: ${this.totalTests}`);
    this.log(`  ✅ Passed: ${this.passedTests}`, 'success');
    
    if (this.failedTests > 0) {
      this.log(`  ❌ Failed: ${this.failedTests}`, 'error');
    }
    
    if (this.skippedTests > 0) {
      this.log(`  ⏭️  Skipped: ${this.skippedTests}`, 'warning');
    }
    
    console.log(`  ⏱️  Total Duration: ${(totalDuration / 1000).toFixed(1)}s`);
    
    console.log('━'.repeat(60));
    
    if (this.failedTests === 0) {
      this.log('✅ All tests passed! System is ready to use.', 'success');
      return 0;
    } else {
      this.log(`❌ ${this.failedTests} test(s) failed. Please check the errors above.`, 'error');
      return 1;
    }
  }

  printErrors() {
    const failures = this.results.filter(r => !r.passed && r.error);
    if (failures.length > 0) {
      console.log('\n' + '━'.repeat(60));
      this.log('❌ FAILED TESTS DETAILS', 'error');
      console.log('━'.repeat(60));
      
      failures.forEach((failure, index) => {
        console.log(`\n${index + 1}. ${failure.suite} > ${failure.test}`);
        this.log(`   Error: ${failure.error.message}`, 'error');
        if (failure.error.stack && TEST_CONFIG.verbose) {
          console.log(`   Stack: ${failure.error.stack.split('\n').slice(0, 3).join('\n          ')}`);
        }
      });
    }
  }
}

export const reporter = new TestReporter();
export default reporter;
