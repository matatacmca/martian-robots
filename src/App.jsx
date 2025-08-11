import { useState, useRef, useEffect } from 'react'
import './App.css'

function App() {
  const sampleInput = '5 3\n1 1 E\nRFRFRFRF\n\n3 2 N\nFRRFLLFFRRFLL\n\n0 3 W\nLLFFFLFLFL';
  const inputRef = useRef(null);
  const [inputValue, setInputValue] = useState(sampleInput);
  const [responseText, setResponseText] = useState('');
  const [gridJSX, setGridJSX] = useState(<></>);

  useEffect(() => {
    processInputs();
  }, []);

  const handleFormSubmit = (e) => {
    e.preventDefault();
    console.log('Form submitted with value:', inputValue);
    processInputs();
  }

  const processInputs = () => {
    const lines = inputValue.split('\n').map(line => line.trim()).filter(line => line.length > 0);
    const robots = [];
    const losses = [];

    if (lines.length < 3) {
      window.alert('Not enough lines in input');
      return;
    }

    const gridSize = lines[0].split(' ').map(Number);
    if(gridSize.length !== 2 || gridSize.some(num => isNaN(num) || num < 0 || num > 50)) { 
      window.alert('Invalid grid size. Must be two numbers between 0 and 50.');
      return;
    }

    // remove the first line which is the grid
    lines.splice(0, 1); 

    // keep looping through the lines, we will trim them off as we process them
    while (lines.length > 0) {
      const positionString = lines[0].trim();
      const positionParts = positionString.split(' ');
      if (positionParts.length !== 3) {
        window.alert('Invalid robot position. Must be in the format "x y direction" where x and y are numbers and direction is one of N, E, S, W.');
        return;
      }

      const x = parseInt(positionParts[0]);
      const y = parseInt(positionParts[1]);
      const direction = positionParts[2].toUpperCase();

      if (isNaN(x) || isNaN(y) || x < 0 || y < 0 || x > gridSize[0] || y > gridSize[1] || !['N', 'E', 'S', 'W'].includes(direction)) {
        window.alert('Invalid robot position. Must be in the format "x y direction" where x and y are numbers and direction is one of N, E, S, W.');
        return;
      }
      lines.splice(0, 1); // remove the position line
      const commands = lines[0].trim();
      if (!/^[LRF]+$/.test(commands)) {
        window.alert('Invalid commands. Must be a string of L, R, and F characters.');
        return;
      }

      // commands have been validated, now we can process them
      const robot = {
        x: x,
        y: y,
        direction: direction,
        alive: true,
      };
      robots.push(robot);
      processRobotCommands(robot, commands, gridSize, losses);
      lines.splice(0,1);
    }
    // we have processed all the instructions, build the response and grid
    buildResponse(robots);
    buildGrid(robots, losses, gridSize);
  }
  const processRobotCommands = (robot, commands, gridSize, losses) => {
    const gridWidth = gridSize[0];
    const gridHeight = gridSize[1];
    const directions = ['N', 'E', 'S', 'W'];
    
    let previousPosition;
    for (let i = 0; i < commands.length; i++) {
      let { x, y, direction } = robot;
      previousPosition = { x, y, direction };
      const command = commands[i];
      if (command === 'L') {
        direction = directions[(directions.indexOf(direction) + 3) % 4];
      } else if (command === 'R') {
        direction = directions[(directions.indexOf(direction) + 1) % 4];
      } else if (command === 'F') {
        if (direction === 'N') {
          y++;
        } else if (direction === 'E') {
          x++;
        } else if (direction === 'S') {
          y--;
        } else if (direction === 'W') {
          x--;
        }
      }
      robot.x = x;
      robot.y = y;
      robot.direction = direction;

      if (x < 0 || y < 0 || x > gridWidth || y > gridHeight) {
        revertMove(robot, previousPosition);
        if(!losses.some(loss => loss.x === previousPosition.x && loss.y === previousPosition.y)){
          robot.alive = false;
          losses.push(previousPosition);
          break;
        }
      }
    };
  }
  const revertMove = (robot, previousPosition) => {
    robot.x = previousPosition.x;
    robot.y = previousPosition.y;
    robot.direction = previousPosition.direction;
  }

  const handleGenerateSample = () => {
    setInputValue(sampleInput);
  }

  const buildGrid = (robots, losses, gridSize) => {
    const gridWidth = gridSize[0];
    const gridHeight = gridSize[1];
    const xCoords = Array.from({ length: gridWidth + 1 }, (_, i) => i);
    const yCoords = Array.from({ length: gridHeight + 1 }, (_, i) => i);
    setGridJSX (<>{
      xCoords.map((x) => (
        yCoords.map((y) => (
          <div 
            key={`${x}-${y}`} 
            className={`grid-cell${losses.some(loss => loss.x === x && loss.y === y) ? ' lost' : robots.some(robot => robot.x === x && robot.y === y) ? ' robot' : ''}`}
            style={{
              width: `calc(100% / ${gridWidth + 1} - 2px)`,
              height: `calc(100% / ${gridHeight + 1} - 2px)`,
            }}
          >
            {
              (() => {
                const robot = robots.find(robot => robot.x === x && robot.y === y);
                return robot ? (robot.alive ? robot.direction : 'LOST') : '';
              })()
            }
          </div>
        ))
      ))
    }</>);
  }

  const buildResponse = (robots) => {
    let response = '';
    robots.forEach(robot => {
      response += `${robot.x} ${robot.y} ${robot.direction}${!robot.alive ? ' LOST' : ''}\n`;
    });
    setResponseText(response);
  }

  return (
    <>
    <div style={{ display: "flex", height: "100vh" }}>
      {/* LEFT PANEL */}
      <div
        className='left-panel'
      >
      <div id="MartianRobots">
        <h1>Martian Robots</h1>
        <div className="card">
          <h2>Control Panel</h2>
          <p>Enter a command sequence below</p>
          <form 
            onSubmit={(e) => { handleFormSubmit(e) }} 
            style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%' }}
          >
            <textarea
              ref={inputRef}
              placeholder="Enter Command >"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
             
            />
            
            <button
              type='submit'
              style={{ width: '100%' }}
            >
              Run Commands
            </button>

            <button
              type='button'
              onClick={() => { handleGenerateSample() }}
              style={{ width: '100%' }}
            >
              Use Sample Text
            </button>
            
          </form>
          <div className="response">
            <h3>Response</h3>
            <pre>{responseText}</pre>
          </div>
        </div>
      </div>
      </div>

      {/* RIGHT PANEL */}
      <div
        className='right-panel'
      >
        {gridJSX}
      </div>
    </div>

    </>
  )
}

export default App
